-- Cart checkout, orders and admin access.
-- Run after products.sql: Supabase Dashboard → SQL Editor → paste → Run. Safe to re-run.

-- ── Admins ────────────────────────────────────────────────────────────────
create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text,
  created_at timestamptz default now()
);
alter table public.admins enable row level security;
grant select on public.admins to authenticated;

drop policy if exists "Admins can see their own row" on public.admins;
create policy "Admins can see their own row" on public.admins
  for select to authenticated using (user_id = auth.uid());

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
grant execute on function public.is_admin() to anon, authenticated;

-- The first account created becomes the admin. Later sign-ups get no admin rights.
create or replace function public.claim_first_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.admins) then
    insert into public.admins (user_id, email) values (new.id, new.email);
  end if;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created_claim_admin on auth.users;
create trigger on_auth_user_created_claim_admin
  after insert on auth.users for each row execute function public.claim_first_admin();

-- ── Products: admins can manage everything (the public still only reads active rows) ──
grant select, insert, update, delete on public.products to authenticated;
grant usage, select on all sequences in schema public to authenticated;

drop policy if exists "Admins read all products" on public.products;
create policy "Admins read all products" on public.products for select to authenticated using (public.is_admin());
drop policy if exists "Admins insert products" on public.products;
create policy "Admins insert products" on public.products for insert to authenticated with check (public.is_admin());
drop policy if exists "Admins update products" on public.products;
create policy "Admins update products" on public.products for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admins delete products" on public.products;
create policy "Admins delete products" on public.products for delete to authenticated using (public.is_admin());

-- ── Orders ────────────────────────────────────────────────────────────────
create table if not exists public.orders (
  id            uuid primary key default gen_random_uuid(),
  number        bigint generated always as identity (start with 1001) unique,
  created_at    timestamptz default now(),
  status        text not null default 'new' check (status in ('new', 'paid', 'shipped', 'delivered', 'cancelled')),
  customer_name text not null,
  email         text not null,
  phone         text,
  address       text not null,
  city          text not null,
  postal_code   text,
  country       text not null,
  notes         text,
  subtotal      numeric(10,2) not null,
  shipping      numeric(10,2) not null,
  total         numeric(10,2) not null
);

create table if not exists public.order_items (
  id         bigint generated always as identity primary key,
  order_id   uuid not null references public.orders (id) on delete cascade,
  product_id bigint references public.products (id) on delete set null,
  name       text not null,
  unit_price numeric(10,2) not null,
  qty        int not null check (qty between 1 and 20)
);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;
grant select, update, delete on public.orders, public.order_items to authenticated;

drop policy if exists "Admins read orders" on public.orders;
create policy "Admins read orders" on public.orders for select to authenticated using (public.is_admin());
drop policy if exists "Admins update orders" on public.orders;
create policy "Admins update orders" on public.orders for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admins delete orders" on public.orders;
create policy "Admins delete orders" on public.orders for delete to authenticated using (public.is_admin());
drop policy if exists "Admins read order items" on public.order_items;
create policy "Admins read order items" on public.order_items for select to authenticated using (public.is_admin());

-- Customers never write to the tables directly. This function prices the order from the
-- products table (the browser cannot change prices), checks stock rules and saves it.
create or replace function public.place_order(p_items jsonb, p_customer jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_subtotal numeric(10,2) := 0;
  v_shipping numeric(10,2);
  v_order    public.orders;
  v_count    int;
  v_found    int;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Your cart is empty';
  end if;
  if jsonb_array_length(p_items) > 30 then
    raise exception 'Too many items in one order';
  end if;
  if coalesce(trim(p_customer->>'name'), '') = '' or coalesce(trim(p_customer->>'address'), '') = ''
     or coalesce(trim(p_customer->>'city'), '') = '' or coalesce(trim(p_customer->>'country'), '') = '' then
    raise exception 'Please fill in your name and full address';
  end if;
  if coalesce(p_customer->>'email', '') !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Please enter a valid email address';
  end if;

  select count(*) into v_count from jsonb_array_elements(p_items) i;
  select count(*), coalesce(sum(p.price * (i->>'qty')::int), 0)
    into v_found, v_subtotal
    from jsonb_array_elements(p_items) i
    join public.products p on p.id = (i->>'id')::bigint and p.active
   where (i->>'qty')::int between 1 and 20;
  if v_found <> v_count then
    raise exception 'Some items in your cart are no longer available. Please refresh and try again.';
  end if;

  v_shipping := case when v_subtotal >= 3000 then 0 else 250 end;  -- rupees

  insert into public.orders (customer_name, email, phone, address, city, postal_code, country, notes, subtotal, shipping, total)
  values (left(trim(p_customer->>'name'), 120), left(lower(trim(p_customer->>'email')), 200), left(p_customer->>'phone', 40),
          left(p_customer->>'address', 300), left(p_customer->>'city', 120), left(p_customer->>'postal_code', 20),
          left(p_customer->>'country', 80), left(p_customer->>'notes', 500), v_subtotal, v_shipping, v_subtotal + v_shipping)
  returning * into v_order;

  insert into public.order_items (order_id, product_id, name, unit_price, qty)
  select v_order.id, p.id, p.name, p.price, (i->>'qty')::int
    from jsonb_array_elements(p_items) i
    join public.products p on p.id = (i->>'id')::bigint;

  return jsonb_build_object('id', v_order.id, 'number', v_order.number, 'total', v_order.total);
end;
$$;
revoke all on function public.place_order(jsonb, jsonb) from public;
grant execute on function public.place_order(jsonb, jsonb) to anon, authenticated;

-- ── Product photo uploads from the admin panel ───────────────────────────
drop policy if exists "Admins upload product images" on storage.objects;
create policy "Admins upload product images" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "Admins update product images" on storage.objects;
create policy "Admins update product images" on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "Admins delete product images" on storage.objects;
create policy "Admins delete product images" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and public.is_admin());
