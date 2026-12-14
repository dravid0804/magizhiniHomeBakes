-- Magizhini Home Bakes — Migration 003
-- Additive, idempotent migration for:
--   1. Owner-only admin_users table & strict is_admin()
--   2. Rich categories (description, icon, color, is_visible)
--   3. Many-to-many product_categories join table + data migration from products.category_id
--   4. Dynamic tags/filters table
--   5. Product CMS fields (is_published, is_archived, sort_order, seo_title, seo_description)
--   6. Updated strict RLS policies & Storage policies

create extension if not exists "pgcrypto";

-- 1. Owner Admin Allowlist Table
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null default 'owner' check (role in ('owner')),
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

-- Update is_admin() so ONLY accounts registered in admin_users pass
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    auth.uid() is not null
    and exists (
      select 1
      from public.admin_users au
      where au.user_id = auth.uid()
         or lower(au.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    );
$$;

drop policy if exists "Admin can read admin_users" on public.admin_users;
create policy "Admin can read admin_users"
  on public.admin_users for select
  using (public.is_admin());

-- 2. Categories enhancements
alter table public.categories add column if not exists description text not null default '';
alter table public.categories add column if not exists icon text not null default '';
alter table public.categories add column if not exists color text not null default '';
alter table public.categories add column if not exists is_visible boolean not null default true;

-- 3. Products enhancements (keep existing category_id for backward compatibility)
alter table public.products add column if not exists is_published boolean not null default true;
alter table public.products add column if not exists is_archived boolean not null default false;
alter table public.products add column if not exists sort_order integer not null default 0;
alter table public.products add column if not exists seo_title text not null default '';
alter table public.products add column if not exists seo_description text not null default '';

create index if not exists idx_products_sort_order on public.products(sort_order asc, created_at desc);

-- 4. Many-to-many product_categories join table
create table if not exists public.product_categories (
  product_id uuid not null references public.products(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (product_id, category_id)
);

create index if not exists idx_product_categories_cat on public.product_categories(category_id, sort_order);

-- Backfill existing products.category_id into product_categories
insert into public.product_categories (product_id, category_id, sort_order)
select id, category_id, 0
from public.products
where category_id is not null
on conflict (product_id, category_id) do nothing;

alter table public.product_categories enable row level security;

-- 5. Manageable Tags / Dietary Filters
create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  color text not null default '',
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.tags enable row level security;

insert into public.tags (name, slug, sort_order, is_visible) values
  ('Eggless', 'eggless', 1, true),
  ('Sugar-free', 'sugar-free', 2, true),
  ('Vegan', 'vegan', 3, true),
  ('Millet-based', 'millet-based', 4, true),
  ('Bestseller', 'bestseller', 5, true),
  ('New', 'new', 6, true)
on conflict (slug) do nothing;

-- 6. Configurable hide_empty_categories setting
insert into public.site_stats (key, value) values
  ('hide_empty_categories', 'false')
on conflict (key) do nothing;

-- 7. Tighten Public & Admin RLS Policies
drop policy if exists "Public can read categories" on public.categories;
create policy "Public can read categories"
  on public.categories for select
  using (is_visible = true or public.is_admin());

drop policy if exists "Public can read available products" on public.products;
create policy "Public can read available products"
  on public.products for select
  using ((is_available = true and is_published = true and is_archived = false) or public.is_admin());

drop policy if exists "Public can read images of available products" on public.product_images;
create policy "Public can read images of available products"
  on public.product_images for select
  using (
    exists (
      select 1 from public.products p
      where p.id = product_images.product_id
        and ((p.is_available = true and p.is_published = true and p.is_archived = false) or public.is_admin())
    )
  );

drop policy if exists "Public can read product_categories" on public.product_categories;
create policy "Public can read product_categories"
  on public.product_categories for select
  using (
    exists (
      select 1 from public.products p
      where p.id = product_categories.product_id
        and ((p.is_available = true and p.is_published = true and p.is_archived = false) or public.is_admin())
    )
  );

drop policy if exists "Admin full access product_categories" on public.product_categories;
create policy "Admin full access product_categories"
  on public.product_categories for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Public can read visible tags" on public.tags;
create policy "Public can read visible tags"
  on public.tags for select
  using (is_visible = true or public.is_admin());

drop policy if exists "Admin full access tags" on public.tags;
create policy "Admin full access tags"
  on public.tags for all
  using (public.is_admin())
  with check (public.is_admin());

-- Tighten storage.objects policies to require public.is_admin() instead of generic authenticated
drop policy if exists "Admin can upload product images" on storage.objects;
create policy "Admin can upload product images"
  on storage.objects for insert
  with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Admin can update product images" on storage.objects;
create policy "Admin can update product images"
  on storage.objects for update
  using (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Admin can delete product images" on storage.objects;
create policy "Admin can delete product images"
  on storage.objects for delete
  using (bucket_id = 'product-images' and public.is_admin());
