-- Owner decisions 2026-12-18: the order keeps the buyer's own contact (the recipient's phone is not the contract party's),
-- a company signer's position, and an Individual's citizen ID for the contract. Earlier orders have none of them.
alter table app_private.orders
  add column contact_phone text check (contact_phone ~ '^\+?[0-9]{8,15}$'),
  add column contact_email text check (char_length(contact_email) between 3 and 254),
  add column signer_position text check (char_length(signer_position) between 1 and 100);

-- The citizen ID has its own table so that whole-row reads of orders never carry it.
create table app_private.order_buyer_ids (
  order_id uuid primary key references app_private.orders(order_id),
  citizen_id text not null check (citizen_id ~ '^[0-9]{12}$'),
  created_at timestamptz not null default now()
);
alter table app_private.order_buyer_ids enable row level security;
revoke all on app_private.order_buyer_ids from public,anon,authenticated,service_role;
grant select,insert on app_private.order_buyer_ids to weavelink_orders;
-- Same rows as the order itself: its Customer, the assigned Sales and the Sales Admin.
create policy order_buyer_ids_read on app_private.order_buyer_ids for select to weavelink_orders
  using (exists(select 1 from app_private.orders o where o.order_id=order_buyer_ids.order_id));
create policy order_buyer_ids_insert on app_private.order_buyer_ids for insert to weavelink_orders
  with check (exists(select 1 from app_private.orders o where o.order_id=order_buyer_ids.order_id
    and o.customer_id=(select nullif(current_setting('app.order_actor',true),'')::uuid) and o.buyer_type='Individual'));
