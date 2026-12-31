-- Run this once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
-- It creates the products table, lets the public site read active products,
-- adds a public bucket for product photos, and seeds four starter products.

create table if not exists public.products (
  id           bigint generated always as identity primary key,
  name         text        not null,
  subtitle     text,
  price        numeric(10,2) not null check (price >= 0),
  image_url    text,                 -- full URL of the product photo (leave empty to show the drawn belt)
  tag          text,                 -- small badge on the card, e.g. 'Gift set', 'New'
  strap_color  text default '#123c33',  -- used only by the drawn fallback
  buckle_color text default '#c9a24a',
  accent_color text default '#f6e3a4',
  sort_order   int  default 0,
  active       boolean default true,
  created_at   timestamptz default now()
);

alter table public.products enable row level security;

-- Newer Supabase projects don't grant table access automatically.
grant select on public.products to anon, authenticated;

drop policy if exists "Public can read active products" on public.products;
create policy "Public can read active products"
  on public.products for select
  to anon, authenticated
  using (active);

-- Public bucket for product photos. Upload in Dashboard → Storage → product-images,
-- then copy the file's public URL into image_url.
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

-- Starter rows: only added when the table is empty, so this file is safe to re-run.
insert into public.products (name, subtitle, price, tag, strap_color, buckle_color, accent_color, sort_order)
select * from (values
  ('Verde Gilt Buckle',   'Brushed brass · fits 1.5″ straps',   58, null,       '#123c33', '#c9a24a', '#f6e3a4', 1),
  ('Obsidian Track Belt', 'Full-grain leather · matte black',   74, null,       '#191919', '#3a3a3a', '#9b9b9b', 2),
  ('Tidewater Canvas',    'Woven strap · casual weekends',      49, null,       '#1f5f57', '#a8a8a8', '#f2f2f2', 3),
  ('Saddle & Gold Set',   'Strap + buckle gift box',            96, 'Gift set', '#6b3a1f', '#c9a24a', '#fbe9b4', 4)
) as v(name, subtitle, price, tag, strap_color, buckle_color, accent_color, sort_order)
where not exists (select 1 from public.products);
