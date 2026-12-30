-- Let every active farm member register and maintain their own equipment.
drop policy if exists equipment_insert_owner_worker on public.equipment;
create policy equipment_insert_member_owned on public.equipment
  for insert to authenticated
  with check (private.is_farm_member(farm_id) and user_id = (select auth.uid()));

drop policy if exists equipment_update_owner_worker on public.equipment;
create policy equipment_update_member_owned on public.equipment
  for update to authenticated
  using (
    private.is_farm_member(farm_id)
    and (user_id = (select auth.uid()) or private.has_farm_role(farm_id, array['owner']::text[]))
  )
  with check (
    private.is_farm_member(farm_id)
    and (user_id = (select auth.uid()) or private.has_farm_role(farm_id, array['owner']::text[]))
  );

drop policy if exists equipment_service_insert_owner_worker on public.equipment_service_records;
create policy equipment_service_insert_member_owned on public.equipment_service_records
  for insert to authenticated
  with check (private.is_farm_member(farm_id) and user_id = (select auth.uid()));

drop policy if exists equipment_service_update_owner_worker on public.equipment_service_records;
create policy equipment_service_update_member_owned on public.equipment_service_records
  for update to authenticated
  using (
    private.is_farm_member(farm_id)
    and (user_id = (select auth.uid()) or private.has_farm_role(farm_id, array['owner']::text[]))
  )
  with check (
    private.is_farm_member(farm_id)
    and (user_id = (select auth.uid()) or private.has_farm_role(farm_id, array['owner']::text[]))
  );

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
  if not private.is_farm_member(_farm_id) then
    raise exception 'Бұл шаруашылыққа рұқсат жоқ.' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.equipment e
    where e.id = _equipment_id and e.farm_id = _farm_id
      and (e.user_id = (select auth.uid()) or private.has_farm_role(_farm_id, array['owner']::text[]))
  ) then
    raise exception 'Техника табылмады немесе оны өзгертуге рұқсат жоқ.' using errcode = '42501';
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
