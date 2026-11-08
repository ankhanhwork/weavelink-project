-- R6-1 (MFG-06 BR-008/BR-013, MFG-07 US-2, MFG-09 US-2.3): pre-production cancellation with simulated full refunds.
alter table app_private.orders
  add column cancelled_at timestamptz,
  add column cancelled_by_user_id uuid references app_private.users(user_id),
  add column cancellation_reason text check(cancellation_reason is null or char_length(btrim(cancellation_reason)) between 1 and 500),
  add column cancelled_from_status text;
grant update(cancelled_at,cancelled_by_user_id,cancellation_reason,cancelled_from_status) on app_private.orders to weavelink_orders;

alter table app_private.order_contracts add column voided_at timestamptz;

create table app_private.order_refunds (
  refund_id uuid primary key default gen_random_uuid(),
  order_id uuid not null references app_private.orders(order_id),
  payment_attempt_id uuid not null references app_private.payment_attempts(payment_attempt_id),
  amount_vnd bigint not null check(amount_vnd>0),
  status text not null default 'Pending' check(status in ('Pending','Succeeded','Failed')),
  requested_by_user_id uuid not null references app_private.users(user_id),
  requested_at timestamptz not null default now(),
  settled_by_user_id uuid references app_private.users(user_id),
  settled_at timestamptz,
  failure_reason text check(failure_reason is null or char_length(failure_reason) between 1 and 500),
  check((status='Pending')=(settled_at is null)),
  check(status<>'Failed' or failure_reason is not null)
);
-- One open or successful refund per captured payment; a failed refund may be retried with a new row.
create unique index order_refund_one_open_per_payment on app_private.order_refunds(payment_attempt_id) where status<>'Failed';
create index order_refunds_order_idx on app_private.order_refunds(order_id,requested_at);

create function app_private.order_refund_guard() returns trigger language plpgsql set search_path='' as $$
begin
  if tg_op='INSERT' then
    if not exists(select 1 from app_private.payment_attempts p join app_private.orders o on o.order_id=p.order_id
      where p.payment_attempt_id=new.payment_attempt_id and p.order_id=new.order_id and p.status='Succeeded'
        and p.amount_vnd=new.amount_vnd and o.status='Cancelled') then
      raise exception 'REFUND_NOT_ELIGIBLE' using errcode='23514';
    end if;
  elsif old.status<>'Pending' then
    raise exception 'REFUND_ALREADY_SETTLED' using errcode='23514';
  end if;
  return new;
end $$;
create trigger order_refund_guard before insert or update on app_private.order_refunds
  for each row execute function app_private.order_refund_guard();

alter table app_private.order_refunds enable row level security;
revoke all on app_private.order_refunds from public,anon,authenticated,service_role;
grant select,insert on app_private.order_refunds to weavelink_orders;
grant update(status,settled_by_user_id,settled_at,failure_reason) on app_private.order_refunds to weavelink_orders;
create policy order_refund_read on app_private.order_refunds for select to weavelink_orders
  using(exists(select 1 from app_private.orders o where o.order_id=order_refunds.order_id));
create policy order_refund_request on app_private.order_refunds for insert to weavelink_orders
  with check(requested_by_user_id=nullif(current_setting('app.order_actor',true),'')::uuid and exists(
    select 1 from app_private.orders o where o.order_id=order_refunds.order_id and
      (o.customer_id=nullif(current_setting('app.order_actor',true),'')::uuid or current_setting('app.order_role',true)='SalesAdmin')));
create policy order_refund_settle on app_private.order_refunds for update to weavelink_orders
  using(current_setting('app.order_role',true)='SalesAdmin')
  with check(current_setting('app.order_role',true)='SalesAdmin' and settled_by_user_id=nullif(current_setting('app.order_actor',true),'')::uuid);

-- MFG-06 BR-008: a cancelled order frees its design-fee allocation only after every captured payment is refunded.
create function app_private.release_cancelled_design_fee(p_order_id uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare actor uuid:=nullif(current_setting('app.order_actor',true),'')::uuid; order_row record;
begin
  select customer_id,status into order_row from app_private.orders where order_id=p_order_id;
  if not found or actor is null or (order_row.customer_id<>actor and not exists(
    select 1 from app_private.staff_accounts s where s.user_id=actor and s.role='SalesAdmin' and s.status='Active')) then
    raise exception 'ORDER_NOT_AUTHORIZED' using errcode='42501';
  end if;
  if order_row.status<>'Cancelled' or exists(select 1 from app_private.payment_attempts p where p.order_id=p_order_id and p.status='Succeeded'
    and not exists(select 1 from app_private.order_refunds r where r.payment_attempt_id=p.payment_attempt_id and r.status='Succeeded')) then
    return false;
  end if;
  update app_private.design_requests set fee_order_id=null,fee_allocation_version=null,version=version+1,updated_at=now()
    where fee_order_id=p_order_id;
  return found;
end $$;
revoke all on function app_private.release_cancelled_design_fee(uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.release_cancelled_design_fee(uuid) to weavelink_orders;
