-- FARMER QAZ equipment and maintenance module.
-- Additive migration; all rows are scoped to a farm and protected by RLS.

create table if not exists public.equipment (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete restrict,
  name text not null check (length(trim(name)) between 2 and 120),
  equipment_type text not null check (equipment_type in (
    'motorcycle','car','tractor','snowmobile','quad','combine','motoblock','generator','custom'
  )),
  brand text,
  model text,
  production_year integer check (production_year is null or production_year between 1950 and 2100),
  engine_volume_cc integer check (engine_volume_cc is null or engine_volume_cc between 1 and 100000),
  meter_unit text not null default 'km' check (meter_unit in ('km','moto_hours','engine_hours')),
  current_meter numeric(12,1) not null default 0 check (current_meter >= 0),
  oil_type text,
  oil_interval_value numeric(12,1) check (oil_interval_value is null or oil_interval_value > 0),
  last_oil_change_meter numeric(12,1) check (last_oil_change_meter is null or last_oil_change_meter >= 0),
  last_oil_change_date date,
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint equipment_id_farm_unique unique (id, farm_id)
);

create index if not exists equipment_farm_active_idx
  on public.equipment (farm_id, is_active, created_at desc);
create index if not exists equipment_user_idx
  on public.equipment (user_id, farm_id);

create table if not exists public.equipment_service_records (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  equipment_id uuid not null,
  user_id uuid not null references auth.users(id) on delete restrict,
  service_type text not null check (service_type in (
    'oil_change','filter_change','inspection','repair','tires','other'
  )),
  service_date date not null default current_date,
  meter_value numeric(12,1) not null check (meter_value >= 0),
  meter_unit text not null check (meter_unit in ('km','moto_hours','engine_hours')),
  cost numeric(12,2) check (cost is null or cost >= 0),
  description text,
  parts text,
  performed_by text,
  next_service_meter numeric(12,1) check (next_service_meter is null or next_service_meter >= 0),
  next_service_date date,
  created_at timestamptz not null default now(),
  constraint equipment_service_same_farm_fk
    foreign key (equipment_id, farm_id) references public.equipment(id, farm_id) on delete cascade
);

create index if not exists equipment_service_farm_date_idx
  on public.equipment_service_records (farm_id, service_date desc);
create index if not exists equipment_service_equipment_date_idx
  on public.equipment_service_records (equipment_id, service_date desc);

alter table public.equipment enable row level security;
alter table public.equipment_service_records enable row level security;

drop policy if exists equipment_select_farm on public.equipment;
create policy equipment_select_farm on public.equipment
  for select to authenticated using (private.is_farm_member(farm_id));

drop policy if exists equipment_insert_owner_worker on public.equipment;
create policy equipment_insert_owner_worker on public.equipment
  for insert to authenticated
  with check (
    private.has_farm_role(farm_id, array['owner','worker']::text[])
    and user_id = (select auth.uid())
  );

drop policy if exists equipment_update_owner_worker on public.equipment;
create policy equipment_update_owner_worker on public.equipment
  for update to authenticated
  using (private.has_farm_role(farm_id, array['owner','worker']::text[]))
  with check (private.has_farm_role(farm_id, array['owner','worker']::text[]));

drop policy if exists equipment_delete_owner on public.equipment;
create policy equipment_delete_owner on public.equipment
  for delete to authenticated
  using (private.has_farm_role(farm_id, array['owner']::text[]));

drop policy if exists equipment_service_select_farm on public.equipment_service_records;
create policy equipment_service_select_farm on public.equipment_service_records
  for select to authenticated using (private.is_farm_member(farm_id));

drop policy if exists equipment_service_insert_owner_worker on public.equipment_service_records;
create policy equipment_service_insert_owner_worker on public.equipment_service_records
  for insert to authenticated
  with check (
    private.has_farm_role(farm_id, array['owner','worker']::text[])
    and user_id = (select auth.uid())
  );

drop policy if exists equipment_service_update_owner_worker on public.equipment_service_records;
create policy equipment_service_update_owner_worker on public.equipment_service_records
  for update to authenticated
  using (private.has_farm_role(farm_id, array['owner','worker']::text[]))
  with check (private.has_farm_role(farm_id, array['owner','worker']::text[]));

drop policy if exists equipment_service_delete_owner on public.equipment_service_records;
create policy equipment_service_delete_owner on public.equipment_service_records
  for delete to authenticated
  using (private.has_farm_role(farm_id, array['owner']::text[]));

grant select, insert, update, delete on public.equipment to authenticated;
grant select, insert, update, delete on public.equipment_service_records to authenticated;

create or replace function public.record_equipment_service(
  _farm_id uuid,
  _equipment_id uuid,
  _service_type text,
  _service_date date,
  _meter_value numeric,
  _meter_unit text,
  _cost numeric default null,
  _description text default null,
  _parts text default null,
  _performed_by text default null,
  _next_service_meter numeric default null,
  _next_service_date date default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  _record_id uuid;
begin
  if not private.has_farm_role(_farm_id, array['owner','worker']::text[]) then
    raise exception 'Бұл әрекетке рұқсат жоқ.' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.equipment e
    where e.id = _equipment_id and e.farm_id = _farm_id
  ) then
    raise exception 'Техника табылмады.' using errcode = 'P0002';
  end if;

  insert into public.equipment_service_records (
    farm_id, equipment_id, user_id, service_type, service_date,
    meter_value, meter_unit, cost, description, parts, performed_by,
    next_service_meter, next_service_date
  ) values (
    _farm_id, _equipment_id, (select auth.uid()), _service_type, _service_date,
    _meter_value, _meter_unit, _cost, _description, _parts, _performed_by,
    _next_service_meter, _next_service_date
  ) returning id into _record_id;

  update public.equipment
  set current_meter = greatest(current_meter, _meter_value),
      last_oil_change_meter = case when _service_type = 'oil_change' then _meter_value else last_oil_change_meter end,
      last_oil_change_date = case when _service_type = 'oil_change' then _service_date else last_oil_change_date end,
      updated_at = now()
  where id = _equipment_id and farm_id = _farm_id;

  return _record_id;
end;
$$;

revoke all on function public.record_equipment_service(uuid,uuid,text,date,numeric,text,numeric,text,text,text,numeric,date) from public, anon;
grant execute on function public.record_equipment_service(uuid,uuid,text,date,numeric,text,numeric,text,text,text,numeric,date) to authenticated;
