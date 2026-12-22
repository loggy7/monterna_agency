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

create table if not exists public.gallery_photos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  image_path text not null,
  likes integer not null default 0 check (likes >= 0),
  featured boolean not null default false,
  first_name text,
  last_name text,
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.gallery_photos enable row level security;
revoke all on public.gallery_photos from anon, authenticated;
grant select on public.gallery_photos to anon, authenticated;
grant insert, update, delete on public.gallery_photos to authenticated;

drop policy if exists "Public can view gallery photos" on public.gallery_photos;
create policy "Public can view gallery photos"
  on public.gallery_photos
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can manage gallery photos" on public.gallery_photos;
create policy "Admins can manage gallery photos"
  on public.gallery_photos
  for all
  to authenticated
  using (public.is_current_admin())
  with check (public.is_current_admin());

insert into public.gallery_photos (
  id, title, category, image_path, likes, featured, first_name, last_name, display_order
)
select seed.id, seed.title, seed.category, seed.image_path, seed.likes, seed.featured,
       seed.first_name, seed.last_name, seed.display_order
from (values
  ('00000000-0000-4000-8000-000000000001'::uuid, 'High Fashion Editorial', 'Fashion', 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&h=1200&fit=crop', 245, true, 'Sofia', 'Laurent', 1),
  ('00000000-0000-4000-8000-000000000002'::uuid, 'Urban Style Shoot', 'Street Style', 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800&h=1200&fit=crop', 189, false, 'Emma', 'Rodriguez', 2),
  ('00000000-0000-4000-8000-000000000003'::uuid, 'Glamour Portrait', 'Beauty', 'https://images.unsplash.com/photo-1509631179647-0177331693ae?w=800&h=1200&fit=crop', 312, true, 'Aria', 'Chen', 3),
  ('00000000-0000-4000-8000-000000000004'::uuid, 'Editorial Campaign', 'Editorial', 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=800&h=1200&fit=crop', 276, false, 'Marcus', 'Johnson', 4),
  ('00000000-0000-4000-8000-000000000005'::uuid, 'Runway Backstage', 'Runway', 'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=800&h=1200&fit=crop', 198, false, 'Isabella', 'Martinez', 5),
  ('00000000-0000-4000-8000-000000000006'::uuid, 'Luxury Fashion', 'Fashion', 'https://images.unsplash.com/photo-1502716119720-b23a93e5fe1b?w=800&h=1200&fit=crop', 421, false, null, null, 6),
  ('00000000-0000-4000-8000-000000000007'::uuid, 'Natural Beauty', 'Beauty', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&h=1200&fit=crop', 367, false, null, null, 7),
  ('00000000-0000-4000-8000-000000000008'::uuid, 'Artistic Portrait', 'Editorial', 'https://images.unsplash.com/photo-1492106087820-71f1a00d2b11?w=800&h=1200&fit=crop', 289, false, null, null, 8),
  ('00000000-0000-4000-8000-000000000009'::uuid, 'Commercial Fashion', 'Commercial', 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=800&h=1200&fit=crop', 234, false, null, null, 9),
  ('00000000-0000-4000-8000-000000000010'::uuid, 'Elegant Style', 'Fashion', 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&h=1200&fit=crop', 298, false, null, null, 10),
  ('00000000-0000-4000-8000-000000000011'::uuid, 'Beauty Close-up', 'Beauty', 'https://images.unsplash.com/photo-1524502397800-2eeaad7c3fe5?w=800&h=1200&fit=crop', 342, false, null, null, 11),
  ('00000000-0000-4000-8000-000000000012'::uuid, 'Fashion Forward', 'Editorial', 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&h=1200&fit=crop', 256, false, null, null, 12),
  ('00000000-0000-4000-8000-000000000013'::uuid, 'Street Fashion', 'Street Style', 'https://images.unsplash.com/photo-1501127122-f385ca6ddd9d?w=800&h=1200&fit=crop', 187, false, null, null, 13),
  ('00000000-0000-4000-8000-000000000014'::uuid, 'Haute Couture', 'Runway', 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=800&h=1200&fit=crop', 405, false, null, null, 14),
  ('00000000-0000-4000-8000-000000000015'::uuid, 'Classic Beauty', 'Beauty', 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=800&h=1200&fit=crop', 321, false, null, null, 15),
  ('00000000-0000-4000-8000-000000000016'::uuid, 'Modern Editorial', 'Editorial', 'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=800&h=1200&fit=crop', 278, false, null, null, 16),
  ('00000000-0000-4000-8000-000000000017'::uuid, 'Commercial Style', 'Commercial', 'https://images.unsplash.com/photo-1479064555552-3ef4979f8908?w=800&h=1200&fit=crop', 213, false, null, null, 17),
  ('00000000-0000-4000-8000-000000000018'::uuid, 'Fashion Editorial', 'Fashion', 'https://images.unsplash.com/photo-1512316609839-ce289d3eba0a?w=800&h=1200&fit=crop', 356, false, null, null, 18)
) as seed(id, title, category, image_path, likes, featured, first_name, last_name, display_order)
where not exists (select 1 from public.gallery_photos);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('model-photos', 'model-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('model-private-photos', 'model-private-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('gallery-photos', 'gallery-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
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

drop policy if exists "Admins can upload gallery photos" on storage.objects;
create policy "Admins can upload gallery photos"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'gallery-photos'
    and public.is_current_admin()
  );

drop policy if exists "Admins can update gallery photos" on storage.objects;
create policy "Admins can update gallery photos"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'gallery-photos'
    and public.is_current_admin()
  )
  with check (
    bucket_id = 'gallery-photos'
    and public.is_current_admin()
  );

drop policy if exists "Admins can delete gallery photos" on storage.objects;
create policy "Admins can delete gallery photos"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'gallery-photos'
    and public.is_current_admin()
  );

notify pgrst, 'reload schema';
