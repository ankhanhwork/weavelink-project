-- MFG-10 v5.0: access for the order role. Batches hold no personal data; registrations are private to their
-- Customer and Sales Admin, so batch progress and settlement run through SECURITY DEFINER functions.
alter table app_private.batches enable row level security;
create policy batches_order_role on app_private.batches for all to weavelink_orders using (true) with check (true);
grant select, insert, update on app_private.batches to weavelink_orders;

alter table app_private.batch_registrations enable row level security;
create policy batch_registration_rows on app_private.batch_registrations for all to weavelink_orders
  using (customer_id = nullif(current_setting('app.order_actor', true), '')::uuid or current_setting('app.order_role', true) = 'SalesAdmin')
  with check (customer_id = nullif(current_setting('app.order_actor', true), '')::uuid or current_setting('app.order_role', true) = 'SalesAdmin');
grant select, insert, update on app_private.batch_registrations to weavelink_orders;

-- Reserved (waiting for sample), Ready and Signed garments of one batch. Signed = deposit verified or later.
create or replace function app_private.batch_progress(p_batch uuid)
returns table(reserved integer, ready integer, signed integer, earliest_needed_by date)
language sql stable security definer set search_path to '' as $$
  select coalesce(sum(r.quantity) filter (where r.state = 'Reserved'), 0)::int,
         coalesce(sum(r.quantity) filter (where r.state in ('Ready','Signed')), 0)::int,
         coalesce(sum(r.quantity) filter (where r.state in ('Ready','Signed') and o.status in ('Confirmed','InProduction','Shipped','DeliveredAwaitingBalance','Completed')), 0)::int,
         min(r.needed_by) filter (where r.state in ('Reserved','Ready','Signed'))
  from app_private.batch_registrations r join app_private.orders o on o.order_id = r.order_id
  where r.batch_id = p_batch;
$$;

-- Apply a settlement decision computed by the application (packages/domain/production/batch.ts).
-- close: status Signing, signing deadline set, Reserved registrations roll to an open batch with the same key.
create or replace function app_private.batch_apply(p_batch uuid, p_decision text, p_today date, p_signing_deadline date, p_next_closes_on date)
returns void language plpgsql security definer set search_path to '' as $$
declare b app_private.batches; nxt uuid;
begin
  select * into b from app_private.batches where batch_id = p_batch for update;
  if b.status <> 'Open' then return; end if;
  if p_decision = 'shortfall' then
    update app_private.batches set status = 'Shortfall', version = version + 1 where batch_id = p_batch;
  elsif p_decision = 'close' then
    update app_private.batches set status = 'Signing', closed_on = p_today, signing_deadline = p_signing_deadline, version = version + 1 where batch_id = p_batch;
    if exists (select 1 from app_private.batch_registrations where batch_id = p_batch and state = 'Reserved') then
      select batch_id into nxt from app_private.batches where status = 'Open' and batch_id <> p_batch and product_id = b.product_id
        and material_profile_id = b.material_profile_id and fabric_color = b.fabric_color and target = b.target order by closes_on limit 1;
      if nxt is null then
        insert into app_private.batches(product_id, material_profile_id, fabric_color, capacity_profile_id, target, closes_on)
        values (b.product_id, b.material_profile_id, b.fabric_color, b.capacity_profile_id, b.target, p_next_closes_on) returning batch_id into nxt;
      end if;
      update app_private.batch_registrations set batch_id = nxt, updated_at = now() where batch_id = p_batch and state = 'Reserved';
    end if;
  else
    raise exception 'INVALID_DECISION' using errcode = '22023';
  end if;
end $$;

-- BR-013: unsigned (expired) registrations of one Customer in the last 30 days.
create or replace function app_private.batch_expired_count(p_customer uuid)
returns integer language sql stable security definer set search_path to '' as $$
  select count(*)::int from app_private.batch_registrations where customer_id = p_customer and state = 'Expired' and updated_at > now() - interval '30 days';
$$;

revoke all on function app_private.batch_progress(uuid), app_private.batch_apply(uuid, text, date, date, date), app_private.batch_expired_count(uuid) from public;
grant execute on function app_private.batch_progress(uuid), app_private.batch_apply(uuid, text, date, date, date), app_private.batch_expired_count(uuid) to weavelink_orders;
