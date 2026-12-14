-- 004_kg_pricing.sql
-- Additive, idempotent migration enabling weight-based (per kg) pricing on products.

alter table public.products
  add column if not exists pricing_type text not null default 'fixed';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'products_pricing_type_check'
  ) then
    alter table public.products
      add constraint products_pricing_type_check
      check (pricing_type in ('fixed', 'per_kg'));
  end if;
end $$;

alter table public.products
  add column if not exists price_per_kg numeric(10, 2);
