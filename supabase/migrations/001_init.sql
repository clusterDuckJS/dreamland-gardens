-- Dreamland Gardens — Supabase Schema, RLS Policies & Storage Bucket
-- Single master QR display stake per plant type & variant

create extension if not exists pgcrypto;

-- 1. Admin allow-list (only listed Supabase Auth users can mutate catalogue data)
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null default 'admin',
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

drop policy if exists "admins_read_own" on public.admins;
create policy "admins_read_own"
  on public.admins
  for select
  to authenticated
  using (auth.uid() = user_id);

-- Helper function (SECURITY DEFINER avoids RLS recursion)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admins
    where user_id = auth.uid()
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- Updated-at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. Nursery Zones
create table if not exists public.zones (
  id text primary key,
  code text not null unique,
  name text not null,
  environment text not null default '',
  description text not null default '',
  highlights text[] not null default '{}',
  image_url text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists zones_set_updated_at on public.zones;
create trigger zones_set_updated_at
  before update on public.zones
  for each row execute function public.set_updated_at();

alter table public.zones enable row level security;

drop policy if exists "zones_public_read" on public.zones;
create policy "zones_public_read"
  on public.zones for select
  to anon, authenticated
  using (true);

drop policy if exists "zones_admin_write" on public.zones;
create policy "zones_admin_write"
  on public.zones for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 3. Plants (species / product listings)
create table if not exists public.plants (
  id text primary key,
  name text not null,
  botanical_name text not null default '',
  category text not null,
  collections text[] not null default '{}',
  short_description text not null default '',
  description text not null default '',
  care_tips text[] not null default '{}',
  zone_id text not null references public.zones(id) on update cascade on delete restrict,
  zone_area text not null default '',
  bench text not null default '',
  light text not null default 'Bright Indirect',
  light_detail text not null default '',
  water text not null default '',
  humidity text not null default '',
  soil text not null default '',
  temperature text not null default '',
  pet_safe boolean not null default false,
  difficulty text not null default 'Easy',
  mature_height text not null default '',
  feed_schedule text not null default '',
  gallery text[] not null default '{}',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists plants_zone_idx on public.plants(zone_id);
create index if not exists plants_category_idx on public.plants(category);

drop trigger if exists plants_set_updated_at on public.plants;
create trigger plants_set_updated_at
  before update on public.plants
  for each row execute function public.set_updated_at();

alter table public.plants enable row level security;

drop policy if exists "plants_public_read" on public.plants;
create policy "plants_public_read"
  on public.plants for select
  to anon, authenticated
  using (is_active = true or public.is_admin());

drop policy if exists "plants_admin_write" on public.plants;
create policy "plants_admin_write"
  on public.plants for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 4. Plant Variants (each row = 1 master QR display tag & unique alphanumeric code)
create table if not exists public.plant_variants (
  code text primary key,
  plant_id text not null references public.plants(id) on delete cascade,
  label text not null,
  pot_size text not null default '',
  pot_finish text not null default '',
  swatch_hex text not null default '#518432',
  height_range text not null default '',
  price numeric(10, 2) not null check (price >= 0),
  compare_at_price numeric(10, 2) check (compare_at_price is null or compare_at_price >= 0),
  stock_status text not null default 'in-stock' check (stock_status in ('in-stock', 'low-stock', 'sold-out')),
  bench_count integer not null default 0 check (bench_count >= 0),
  stock_note text,
  image_url text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint variant_code_uppercase_alnum check (code ~ '^[A-Z0-9]{2,24}$')
);

create index if not exists plant_variants_plant_idx on public.plant_variants(plant_id);

drop trigger if exists plant_variants_set_updated_at on public.plant_variants;
create trigger plant_variants_set_updated_at
  before update on public.plant_variants
  for each row execute function public.set_updated_at();

alter table public.plant_variants enable row level security;

drop policy if exists "variants_public_read" on public.plant_variants;
create policy "variants_public_read"
  on public.plant_variants for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.plants p
      where p.id = plant_variants.plant_id
        and (p.is_active = true or public.is_admin())
    )
  );

drop policy if exists "variants_admin_write" on public.plant_variants;
create policy "variants_admin_write"
  on public.plant_variants for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 5. Storage bucket for plant photos (public read, admin-only upload/delete)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'plant-images',
  'plant-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "plant_images_public_read" on storage.objects;
create policy "plant_images_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'plant-images');

drop policy if exists "plant_images_admin_insert" on storage.objects;
create policy "plant_images_admin_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'plant-images' and public.is_admin());

drop policy if exists "plant_images_admin_update" on storage.objects;
create policy "plant_images_admin_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'plant-images' and public.is_admin())
  with check (bucket_id = 'plant-images' and public.is_admin());

drop policy if exists "plant_images_admin_delete" on storage.objects;
create policy "plant_images_admin_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'plant-images' and public.is_admin());
