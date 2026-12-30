-- FARMER QAZ: searchable veterinary medicine directory.
-- The table stores reviewed/extended medicine details; the public registry catalog
-- is also queried live from the CC BY 4.0 open-data feed at galen.kz/data/v1/products.json.
create table if not exists public.veterinary_medicines (
  id uuid primary key default gen_random_uuid(),
  registration_number text,
  registration_status text not null default 'unknown' check (registration_status in ('registered','expired','suspended','unverified','unknown')),
  brand_name text not null,
  name_kk text,
  name_ru text,
  active_ingredient text,
  strength text,
  dosage_form text,
  manufacturer text,
  country_of_origin text,
  species text[] not null default '{}',
  indications_kk text,
  indications_ru text,
  administration_route text,
  dosage_instructions text,
  frequency_duration text,
  contraindications text,
  adverse_reactions text,
  meat_withdrawal_days integer check (meat_withdrawal_days is null or meat_withdrawal_days >= 0),
  milk_withdrawal_days integer check (milk_withdrawal_days is null or milk_withdrawal_days >= 0),
  storage_conditions text,
  shelf_life text,
  warnings text,
  leaflet_url text,
  official_source_url text,
  source_name text,
  source_checked_at date,
  language text[] not null default array['kk','ru']::text[],
  search_terms text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists veterinary_medicines_brand_name_idx
  on public.veterinary_medicines using gin (to_tsvector('simple', coalesce(brand_name,'') || ' ' || coalesce(name_kk,'') || ' ' || coalesce(name_ru,'') || ' ' || coalesce(active_ingredient,'')));
create index if not exists veterinary_medicines_registration_idx
  on public.veterinary_medicines (registration_status, brand_name);
alter table public.veterinary_medicines enable row level security;
drop policy if exists "Authenticated users can read veterinary medicine directory" on public.veterinary_medicines;
create policy "Authenticated users can read veterinary medicine directory"
  on public.veterinary_medicines for select to authenticated using (true);
revoke insert, update, delete on public.veterinary_medicines from anon, authenticated;
grant select on public.veterinary_medicines to authenticated;
