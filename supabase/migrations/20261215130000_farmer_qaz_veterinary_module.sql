-- FARMER QAZ veterinary module migration
-- Apply only once to a project with the core FARMER QAZ schema.

create or replace function private.has_farm_role(_farm_id uuid, _roles text[])
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.farm_members m
    where m.farm_id = _farm_id
      and m.user_id = (select auth.uid())
      and m.status = 'active'
      and m.role = any(_roles)
  );
$$;
revoke all on function private.has_farm_role(uuid, text[]) from public;
grant execute on function private.has_farm_role(uuid, text[]) to authenticated;

alter table public.animals
  add column if not exists group_name text,
  add column if not exists withdrawal_meat_until date,
  add column if not exists withdrawal_milk_until date;

alter table public.treatments
  add column if not exists batch_number text,
  add column if not exists expiry_date date,
  add column if not exists vet_name text,
  add column if not exists withdrawal_meat_until date,
  add column if not exists withdrawal_milk_until date,
  add column if not exists group_name text;

alter table public.vaccinations
  add column if not exists batch_number text,
  add column if not exists expiry_date date,
  add column if not exists administered_by text;

alter table public.treatments drop constraint if exists treatments_animal_user_fk;
alter table public.vaccinations drop constraint if exists vaccinations_animal_user_fk;

create table if not exists public.vet_emergency_alerts (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  animal_id uuid null,
  user_id uuid not null references auth.users(id) on delete cascade,
  symptoms text not null,
  severity text not null check (severity in ('medium','high','critical')),
  status text not null default 'open' check (status in ('open','acknowledged','resolved')),
  handled_by uuid null references auth.users(id) on delete set null,
  handled_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint vet_alert_symptoms_nonempty check (length(trim(symptoms)) > 0),
  constraint vet_alert_animal_same_farm_fk
    foreign key (animal_id, farm_id) references public.animals(id, farm_id) on delete set null (animal_id)
);
create index if not exists vet_emergency_alerts_farm_created_idx
  on public.vet_emergency_alerts (farm_id, created_at desc);
create index if not exists vet_emergency_alerts_open_idx
  on public.vet_emergency_alerts (farm_id, status) where status <> 'resolved';

alter table public.vet_emergency_alerts enable row level security;
drop policy if exists vet_alerts_select_farm on public.vet_emergency_alerts;
create policy vet_alerts_select_farm on public.vet_emergency_alerts
for select to authenticated using (private.is_farm_member(farm_id));
drop policy if exists vet_alerts_insert_member on public.vet_emergency_alerts;
create policy vet_alerts_insert_member on public.vet_emergency_alerts
for insert to authenticated
with check (private.is_farm_member(farm_id) and user_id = (select auth.uid()));
drop policy if exists vet_alerts_update_vet_owner on public.vet_emergency_alerts;
create policy vet_alerts_update_vet_owner on public.vet_emergency_alerts
for update to authenticated
using (private.has_farm_role(farm_id, array['owner','vet']::text[]))
with check (private.has_farm_role(farm_id, array['owner','vet']::text[]));
grant select, insert, update on public.vet_emergency_alerts to authenticated;

drop policy if exists treatments_insert_farm on public.treatments;
create policy treatments_insert_farm on public.treatments
for insert to authenticated
with check (private.has_farm_role(farm_id, array['owner','vet']::text[]) and user_id = (select auth.uid()));
drop policy if exists treatments_update_creator on public.treatments;
create policy treatments_update_creator on public.treatments
for update to authenticated
using (private.has_farm_role(farm_id, array['owner','vet']::text[]) and user_id = (select auth.uid()))
with check (private.has_farm_role(farm_id, array['owner','vet']::text[]) and user_id = (select auth.uid()));
drop policy if exists treatments_delete_creator on public.treatments;
create policy treatments_delete_creator on public.treatments
for delete to authenticated
using (private.has_farm_role(farm_id, array['owner','vet']::text[]) and user_id = (select auth.uid()));

drop policy if exists vaccinations_insert_farm on public.vaccinations;
create policy vaccinations_insert_farm on public.vaccinations
for insert to authenticated
with check (private.has_farm_role(farm_id, array['owner','vet']::text[]) and user_id = (select auth.uid()));
drop policy if exists vaccinations_update_creator on public.vaccinations;
create policy vaccinations_update_creator on public.vaccinations
for update to authenticated
using (private.has_farm_role(farm_id, array['owner','vet']::text[]) and user_id = (select auth.uid()))
with check (private.has_farm_role(farm_id, array['owner','vet']::text[]) and user_id = (select auth.uid()));
drop policy if exists vaccinations_delete_creator on public.vaccinations;
create policy vaccinations_delete_creator on public.vaccinations
for delete to authenticated
using (private.has_farm_role(farm_id, array['owner','vet']::text[]) and user_id = (select auth.uid()));

drop policy if exists animals_update_creator on public.animals;
create policy animals_update_creator on public.animals
for update to authenticated
using (
  private.is_farm_member(farm_id)
  and (user_id = (select auth.uid()) or private.has_farm_role(farm_id, array['owner','vet']::text[]))
)
with check (
  private.is_farm_member(farm_id)
  and (user_id = (select auth.uid()) or private.has_farm_role(farm_id, array['owner','vet']::text[]))
);

create or replace function public.record_group_treatment(
  _farm_id uuid, _group_name text, _medicine text, _dosage text, _batch_number text,
  _expiry_date date, _vet_name text, _meat_days integer default 0,
  _milk_days integer default 0, _notes text default null
)
returns integer
language plpgsql security invoker set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_today date := current_date;
  v_meat_until date;
  v_milk_until date;
  v_count integer;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if not private.has_farm_role(_farm_id, array['owner','vet']::text[]) then
    raise exception 'Only farm owner or veterinarian can register treatment';
  end if;
  if length(trim(coalesce(_group_name, ''))) = 0 then raise exception 'Group name is required'; end if;
  if coalesce(_meat_days,0) < 0 or coalesce(_milk_days,0) < 0 then
    raise exception 'Withdrawal days cannot be negative';
  end if;
  v_meat_until := case when coalesce(_meat_days,0) > 0 then v_today + _meat_days else null end;
  v_milk_until := case when coalesce(_milk_days,0) > 0 then v_today + _milk_days else null end;

  insert into public.treatments (
    farm_id,user_id,animal_id,diagnosis,medicine,dosage,treated_on,notes,
    batch_number,expiry_date,vet_name,withdrawal_meat_until,withdrawal_milk_until,group_name
  )
  select _farm_id,v_user_id,a.id,null,_medicine,_dosage,v_today,_notes,
    _batch_number,_expiry_date,_vet_name,v_meat_until,v_milk_until,_group_name
  from public.animals a
  where a.farm_id = _farm_id and a.group_name = _group_name;
  get diagnostics v_count = row_count;
  if v_count = 0 then raise exception 'No animals found in this group'; end if;

  update public.animals a
  set withdrawal_meat_until = case when v_meat_until is null then a.withdrawal_meat_until else greatest(coalesce(a.withdrawal_meat_until,v_meat_until),v_meat_until) end,
      withdrawal_milk_until = case when v_milk_until is null then a.withdrawal_milk_until else greatest(coalesce(a.withdrawal_milk_until,v_milk_until),v_milk_until) end,
      updated_at = now()
  where a.farm_id = _farm_id and a.group_name = _group_name;
  return v_count;
end;
$$;
revoke all on function public.record_group_treatment(uuid,text,text,text,text,date,text,integer,integer,text) from public;
grant execute on function public.record_group_treatment(uuid,text,text,text,text,date,text,integer,integer,text) to authenticated;
