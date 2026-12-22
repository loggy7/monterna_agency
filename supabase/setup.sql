create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
revoke all on public.admin_users from anon, authenticated;

create or replace function public.is_current_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
  );
$$;

grant execute on function public.is_current_admin() to anon, authenticated;

create table if not exists public.models (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null,
  nickname text,
  birth_date date not null,
  age integer not null check (age >= 0),
  city text not null,
  phone text not null,
  email text,
  education_level text,
  category text not null,
  height integer not null check (height > 0),
  weight integer,
  eye_color text,
  hair_color text,
  skin_color text,
  clothing_size text,
  shoe_size text,
  bust integer,
  waist integer,
  hips integer,
  skills text,
  status text not null default 'active' check (status in ('active', 'inactive')),
  headshot_path text not null,
  full_body_path text not null,
  created_at timestamptz not null default now()
);

alter table public.models enable row level security;
revoke all on public.models from anon;
grant select, insert, update, delete on public.models to authenticated;

drop policy if exists "Admins can manage models" on public.models;
create policy "Admins can manage models"
  on public.models
  for all
  to authenticated
  using (public.is_current_admin())
  with check (public.is_current_admin());

create or replace view public.public_models
with (security_invoker = false)
as
  select
    id,
    first_name,
    last_name,
    category,
    city,
    height,
    bust,
    waist,
    hips,
    headshot_path,
    created_at
  from public.models
  where status = 'active';

grant select on public.public_models to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('model-photos', 'model-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('model-private-photos', 'model-private-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admins can upload model photos" on storage.objects;
create policy "Admins can upload model photos"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id in ('model-photos', 'model-private-photos')
    and public.is_current_admin()
  );

drop policy if exists "Admins can update model photos" on storage.objects;
create policy "Admins can update model photos"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id in ('model-photos', 'model-private-photos')
    and public.is_current_admin()
  )
  with check (
    bucket_id in ('model-photos', 'model-private-photos')
    and public.is_current_admin()
  );

drop policy if exists "Admins can delete model photos" on storage.objects;
create policy "Admins can delete model photos"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id in ('model-photos', 'model-private-photos')
    and public.is_current_admin()
  );
