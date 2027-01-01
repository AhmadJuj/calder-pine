-- Payment receipts: customers paying by transfer upload a screenshot or PDF; only admins can open it.
-- Run after admin.sql: Supabase Dashboard → SQL Editor → paste → Run. Safe to re-run.

alter table public.orders add column if not exists receipt_at timestamptz;

-- Private bucket: no public links, 10 MB, images and PDF only
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('payment-receipts', 'payment-receipts', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Files are stored as <order id>/<random id>.<ext>. The order id is random and only shown to the browser that
-- placed the order, so it works as the customer's ticket. At most 5 files per unpaid transfer order, for 30 days.
create or replace function public.can_upload_receipt(p_name text)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare
  v_order uuid;
begin
  if p_name !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(jpg|png|webp|pdf)$' then
    return false;
  end if;
  v_order := split_part(p_name, '/', 1)::uuid;
  return exists (
    select 1 from public.orders o
     where o.id = v_order and o.payment_method = 'transfer' and o.payment_status = 'unpaid'
       and o.status not in ('cancelled', 'returned') and o.created_at > now() - interval '30 days'
  ) and (
    select count(*) from storage.objects f
     where f.bucket_id = 'payment-receipts' and f.name like v_order::text || '/%'
  ) < 5;
end;
$$;
revoke all on function public.can_upload_receipt(text) from public;
grant execute on function public.can_upload_receipt(text) to anon, authenticated;

drop policy if exists "Customers upload payment receipts" on storage.objects;
create policy "Customers upload payment receipts" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'payment-receipts' and public.can_upload_receipt(name));
drop policy if exists "Admins read payment receipts" on storage.objects;
create policy "Admins read payment receipts" on storage.objects for select to authenticated
  using (bucket_id = 'payment-receipts' and public.is_admin());
drop policy if exists "Admins delete payment receipts" on storage.objects;
create policy "Admins delete payment receipts" on storage.objects for delete to authenticated
  using (bucket_id = 'payment-receipts' and public.is_admin());

-- Called after an upload: flags the order for the admin. Does nothing unless a new file is really there.
create or replace function public.receipt_sent(p_order uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.orders o set receipt_at = now()
   where o.id = p_order and o.payment_method = 'transfer'
     and exists (select 1 from storage.objects f
                  where f.bucket_id = 'payment-receipts' and f.name like p_order::text || '/%'
                    and f.created_at > coalesce(o.receipt_at, '-infinity'::timestamptz));
  if not found then return false; end if;
  insert into public.order_events (order_id, actor, message) values (p_order, 'customer', 'Payment receipt uploaded');
  return true;
end;
$$;
revoke all on function public.receipt_sent(uuid) from public;
grant execute on function public.receipt_sent(uuid) to anon, authenticated;
