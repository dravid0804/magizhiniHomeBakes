-- Rollback SQL for Migration 003 (preserves existing products, categories, images, orders, reviews)

drop policy if exists "Admin can upload product images" on storage.objects;
create policy "Admin can upload product images"
  on storage.objects for insert
  with check (bucket_id = 'product-images' and auth.role() = 'authenticated');

drop policy if exists "Admin can update product images" on storage.objects;
create policy "Admin can update product images"
  on storage.objects for update
  using (bucket_id = 'product-images' and auth.role() = 'authenticated');

drop policy if exists "Admin can delete product images" on storage.objects;
create policy "Admin can delete product images"
  on storage.objects for delete
  using (bucket_id = 'product-images' and auth.role() = 'authenticated');

drop policy if exists "Public can read available products" on public.products;
create policy "Public can read available products"
  on public.products for select
  using (is_available = true or public.is_admin());

drop policy if exists "Public can read images of available products" on public.product_images;
create policy "Public can read images of available products"
  on public.product_images for select
  using (
    exists (
      select 1 from public.products p
      where p.id = product_images.product_id
        and (p.is_available = true or public.is_admin())
    )
  );

drop policy if exists "Public can read categories" on public.categories;
create policy "Public can read categories"
  on public.categories for select
  using (true);

drop table if exists public.product_categories;
drop table if exists public.tags;
drop table if exists public.admin_users;

create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select auth.role() = 'authenticated';
$$;

alter table public.categories drop column if exists description;
alter table public.categories drop column if exists icon;
alter table public.categories drop column if exists color;
alter table public.categories drop column if exists is_visible;

alter table public.products drop column if exists is_published;
alter table public.products drop column if exists is_archived;
alter table public.products drop column if exists sort_order;
alter table public.products drop column if exists seo_title;
alter table public.products drop column if exists seo_description;

delete from public.site_stats where key = 'hide_empty_categories';
