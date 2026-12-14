-- 004_rollback.sql
-- Reverts 004_kg_pricing.sql safely.

alter table public.products
  drop constraint if exists products_pricing_type_check;

alter table public.products
  drop column if exists price_per_kg;

alter table public.products
  drop column if exists pricing_type;
