-- Emerald Belts: full admin panel (order management, stock, settings, order history, admins).
-- Run after products.sql and shop.sql: Supabase Dashboard → SQL Editor → paste → Run. Safe to re-run.

-- ── Store settings (one row) ─────────────────────────────────────────────
create table if not exists public.store_settings (
  id               int primary key default 1 check (id = 1),
  store_name       text not null default 'Emerald Belts',
  announcement     text not null default 'Free shipping over Rs 3,000 · 60-night fit guarantee',
  shipping_fee     numeric(10,2) not null default 250 check (shipping_fee >= 0),
  free_shipping_at numeric(10,2) not null default 3000 check (free_shipping_at >= 0),
  cod_enabled      boolean not null default true,
  transfer_enabled boolean not null default true,
  transfer_details text not null default 'Send the total to our JazzCash / Easypaisa / bank account and WhatsApp us the receipt with your order number.',
  contact_email    text,
  contact_phone    text,
  whatsapp         text,
  low_stock_at     int not null default 5 check (low_stock_at >= 0),
  updated_at       timestamptz default now()
);
insert into public.store_settings (id) values (1) on conflict (id) do nothing;
alter table public.store_settings enable row level security;
grant select on public.store_settings to anon, authenticated;
grant update on public.store_settings to authenticated;
drop policy if exists "Anyone reads store settings" on public.store_settings;
create policy "Anyone reads store settings" on public.store_settings for select using (true);
drop policy if exists "Admins update store settings" on public.store_settings;
create policy "Admins update store settings" on public.store_settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ── Products: stock (empty = unlimited) ──────────────────────────────────
alter table public.products add column if not exists stock int check (stock is null or stock >= -1000);

-- ── Orders: fulfilment, payment, courier, private notes ──────────────────
alter table public.orders add column if not exists payment_method text not null default 'cod';
alter table public.orders add column if not exists payment_status text not null default 'unpaid';
alter table public.orders add column if not exists courier text;
alter table public.orders add column if not exists tracking_number text;
alter table public.orders add column if not exists admin_note text;
alter table public.orders add column if not exists updated_at timestamptz default now();

alter table public.orders drop constraint if exists orders_status_check;
update public.orders set status = 'confirmed', payment_status = 'paid' where status = 'paid';
alter table public.orders add constraint orders_status_check
  check (status in ('new', 'confirmed', 'shipped', 'delivered', 'cancelled', 'returned'));
alter table public.orders drop constraint if exists orders_payment_status_check;
alter table public.orders add constraint orders_payment_status_check check (payment_status in ('unpaid', 'paid', 'refunded'));
alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders add constraint orders_payment_method_check check (payment_method in ('cod', 'transfer'));

create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status);
create index if not exists order_items_order_idx on public.order_items (order_id);

-- ── Order history (who changed what, when) ───────────────────────────────
create table if not exists public.order_events (
  id         bigint generated always as identity primary key,
  order_id   uuid not null references public.orders (id) on delete cascade,
  created_at timestamptz default now(),
  actor      text,
  message    text not null
);
create index if not exists order_events_order_idx on public.order_events (order_id, created_at);
alter table public.order_events enable row level security;
grant select, insert on public.order_events to authenticated;
drop policy if exists "Admins read order events" on public.order_events;
create policy "Admins read order events" on public.order_events for select to authenticated using (public.is_admin());
drop policy if exists "Admins add order events" on public.order_events;
create policy "Admins add order events" on public.order_events for insert to authenticated with check (public.is_admin());

-- Logs changes, keeps updated_at fresh and returns stock when an order is cancelled or returned.
create or replace function public.orders_track_changes()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_actor text := coalesce(auth.jwt() ->> 'email', 'system');
  v_was_void boolean;
  v_is_void boolean;
begin
  if tg_op = 'INSERT' then
    insert into order_events (order_id, actor, message) values (new.id, 'customer', 'Order placed (' ||
      case new.payment_method when 'cod' then 'cash on delivery' else 'bank / wallet transfer' end || ')');
    return new;
  end if;

  new.updated_at := now();
  if new.status is distinct from old.status then
    insert into order_events (order_id, actor, message) values (new.id, v_actor, 'Status: ' || old.status || ' → ' || new.status);
    v_was_void := old.status in ('cancelled', 'returned');
    v_is_void  := new.status in ('cancelled', 'returned');
    if v_is_void and not v_was_void then
      update products p set stock = p.stock + i.qty from order_items i
       where i.order_id = new.id and i.product_id = p.id and p.stock is not null;
      insert into order_events (order_id, actor, message) values (new.id, 'system', 'Items returned to stock');
    elsif v_was_void and not v_is_void then
      update products p set stock = p.stock - i.qty from order_items i
       where i.order_id = new.id and i.product_id = p.id and p.stock is not null;
      insert into order_events (order_id, actor, message) values (new.id, 'system', 'Items taken from stock again');
    end if;
  end if;
  if new.payment_status is distinct from old.payment_status then
    insert into order_events (order_id, actor, message) values (new.id, v_actor, 'Payment: ' || old.payment_status || ' → ' || new.payment_status);
  end if;
  if new.tracking_number is distinct from old.tracking_number or new.courier is distinct from old.courier then
    insert into order_events (order_id, actor, message)
    values (new.id, v_actor, 'Tracking: ' || coalesce(nullif(concat_ws(' ', new.courier, new.tracking_number), ''), 'removed'));
  end if;
  return new;
end;
$$;
drop trigger if exists orders_track_changes on public.orders;
create trigger orders_track_changes before update on public.orders for each row execute function public.orders_track_changes();
drop trigger if exists orders_track_insert on public.orders;
create trigger orders_track_insert after insert on public.orders for each row execute function public.orders_track_changes();

-- ── Checkout: prices, stock, shipping and payment method all decided here ──
create or replace function public.place_order(p_items jsonb, p_customer jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_subtotal numeric(10,2) := 0;
  v_shipping numeric(10,2);
  v_order    public.orders;
  v_set      public.store_settings;
  v_count    int;
  v_found    int;
  v_short    text;
  v_method   text := coalesce(nullif(p_customer->>'payment_method', ''), 'cod');
begin
  select * into v_set from store_settings where id = 1;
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
  if length(regexp_replace(coalesce(p_customer->>'phone', ''), '\D', '', 'g')) < 10 then
    raise exception 'Please enter a phone number we can reach you on';
  end if;
  if v_method not in ('cod', 'transfer')
     or (v_method = 'cod' and not v_set.cod_enabled)
     or (v_method = 'transfer' and not v_set.transfer_enabled) then
    raise exception 'Please choose a payment method';
  end if;

  select count(*) into v_count from jsonb_array_elements(p_items) i;
  select count(*), coalesce(sum(p.price * (i->>'qty')::int), 0)
    into v_found, v_subtotal
    from jsonb_array_elements(p_items) i
    join products p on p.id = (i->>'id')::bigint and p.active
   where (i->>'qty')::int between 1 and 20;
  if v_found <> v_count then
    raise exception 'Some items in your cart are no longer available. Please refresh and try again.';
  end if;

  -- Lock the rows so two customers can't buy the last one at the same time
  perform 1 from products where id in (select (i->>'id')::bigint from jsonb_array_elements(p_items) i) for update;
  select string_agg(p.name, ', ') into v_short
    from jsonb_array_elements(p_items) i join products p on p.id = (i->>'id')::bigint
   where p.stock is not null and p.stock < (i->>'qty')::int;
  if v_short is not null then
    raise exception 'Sorry, not enough stock for: %', v_short;
  end if;

  v_shipping := case when v_subtotal >= v_set.free_shipping_at then 0 else v_set.shipping_fee end;

  insert into orders (customer_name, email, phone, address, city, postal_code, country, notes, subtotal, shipping, total, payment_method)
  values (left(trim(p_customer->>'name'), 120), left(lower(trim(p_customer->>'email')), 200), left(p_customer->>'phone', 40),
          left(p_customer->>'address', 300), left(p_customer->>'city', 120), left(p_customer->>'postal_code', 20),
          left(p_customer->>'country', 80), left(p_customer->>'notes', 500), v_subtotal, v_shipping, v_subtotal + v_shipping, v_method)
  returning * into v_order;

  insert into order_items (order_id, product_id, name, unit_price, qty)
  select v_order.id, p.id, p.name, p.price, (i->>'qty')::int
    from jsonb_array_elements(p_items) i
    join products p on p.id = (i->>'id')::bigint;

  update products p set stock = p.stock - (i->>'qty')::int
    from jsonb_array_elements(p_items) i
   where p.id = (i->>'id')::bigint and p.stock is not null;

  return jsonb_build_object('id', v_order.id, 'number', v_order.number, 'total', v_order.total, 'payment_method', v_method);
end;
$$;
revoke all on function public.place_order(jsonb, jsonb) from public;
grant execute on function public.place_order(jsonb, jsonb) to anon, authenticated;

-- ── Managing admins from the panel ───────────────────────────────────────
drop policy if exists "Admins can see their own row" on public.admins;
drop policy if exists "Admins see all admins" on public.admins;
create policy "Admins see all admins" on public.admins for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- The person must have created an account at /admin first.
create or replace function public.add_admin(p_email text)
returns text language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.is_admin() then raise exception 'Only admins can add admins'; end if;
  select id into v_id from auth.users where lower(email) = lower(trim(p_email));
  if v_id is null then raise exception 'No account with that email. Ask them to sign up at /admin first.'; end if;
  insert into admins (user_id, email) values (v_id, lower(trim(p_email))) on conflict (user_id) do nothing;
  return 'ok';
end;
$$;
revoke all on function public.add_admin(text) from public;
grant execute on function public.add_admin(text) to authenticated;

create or replace function public.remove_admin(p_user uuid)
returns text language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only admins can remove admins'; end if;
  if p_user = auth.uid() then raise exception 'You can''t remove yourself'; end if;
  delete from admins where user_id = p_user;
  return 'ok';
end;
$$;
revoke all on function public.remove_admin(uuid) from public;
grant execute on function public.remove_admin(uuid) to authenticated;
