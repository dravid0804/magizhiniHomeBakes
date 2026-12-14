-- Magizhini Home Bakes — Initial Schema & Row Level Security
-- Run this in Supabase SQL Editor or via Supabase CLI (`supabase db push`)

create extension if not exists "pgcrypto";

-- 1. Categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 2. Products
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  short_description text not null,
  description text not null,
  price numeric(10, 2) not null check (price > 0),
  variants jsonb not null default '[]'::jsonb,
  category_id uuid references public.categories(id) on delete set null,
  tags text[] not null default '{}',
  ingredients text not null default '',
  allergens text not null default '',
  shelf_life text not null default '',
  serving_size text not null default '',
  how_its_made text default '',
  customisation_notes text default '',
  rating_avg numeric(3, 2) not null default 5.0,
  is_featured boolean not null default false,
  is_available boolean not null default true,
  is_placeholder_image boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_featured on public.products(is_featured) where is_featured = true;
create index if not exists idx_products_available on public.products(is_available) where is_available = true;

-- 3. Product Images
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  alt text not null default 'Magizhini Home Bakes item',
  sort_order integer not null default 0
);

create index if not exists idx_product_images_product on public.product_images(product_id, sort_order);

-- 4. Orders (order requests confirmed offline by phone/WhatsApp)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  customer_name text not null,
  phone text not null,
  email text not null,
  address jsonb not null,
  delivery_type text not null check (delivery_type in ('delivery', 'pickup')),
  preferred_date date not null,
  preferred_slot text not null,
  notes text default '',
  admin_notes text default '',
  items jsonb not null,
  total numeric(10, 2) not null check (total >= 0),
  status text not null default 'new' check (status in ('new', 'contacted', 'confirmed', 'delivered', 'cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_orders_created on public.orders(created_at desc);

-- 5. Reviews
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  product_id uuid references public.products(id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create index if not exists idx_reviews_status on public.reviews(status, created_at desc);

-- 6. Site Stats (Achievements & Contact Overrides)
create table if not exists public.site_stats (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security on all tables
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.orders enable row level security;
alter table public.reviews enable row level security;
alter table public.site_stats enable row level security;

-- Helper function: checks if authenticated user is the owner/admin
create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select auth.role() = 'authenticated';
$$;

-- Public READ policies
create policy "Public can read categories"
  on public.categories for select
  using (true);

create policy "Public can read available products"
  on public.products for select
  using (is_available = true or public.is_admin());

create policy "Public can read images of available products"
  on public.product_images for select
  using (
    exists (
      select 1 from public.products p
      where p.id = product_images.product_id
        and (p.is_available = true or public.is_admin())
    )
  );

create policy "Public can read approved reviews"
  on public.reviews for select
  using (status = 'approved' or public.is_admin());

create policy "Public can read site stats"
  on public.site_stats for select
  using (true);

-- Public INSERT policies (orders & pending reviews only)
create policy "Public can submit new order requests"
  on public.orders for insert
  with check (status = 'new');

create policy "Public can submit pending reviews"
  on public.reviews for insert
  with check (status = 'pending');

-- Authenticated Admin full access
create policy "Admin full access categories"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admin full access products"
  on public.products for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admin full access product_images"
  on public.product_images for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admin full access orders"
  on public.orders for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admin full access reviews"
  on public.reviews for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admin full access site_stats"
  on public.site_stats for all
  using (public.is_admin())
  with check (public.is_admin());

-- Storage bucket for product photos
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "Public can view product images"
  on storage.objects for select
  using (bucket_id = 'product-images');

create policy "Admin can upload product images"
  on storage.objects for insert
  with check (bucket_id = 'product-images' and auth.role() = 'authenticated');

create policy "Admin can update product images"
  on storage.objects for update
  using (bucket_id = 'product-images' and auth.role() = 'authenticated');

create policy "Admin can delete product images"
  on storage.objects for delete
  using (bucket_id = 'product-images' and auth.role() = 'authenticated');
