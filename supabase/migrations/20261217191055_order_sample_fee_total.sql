-- BUG-18 and BUG-19: 20261216150000 added orders.sample_fee_vnd but left three places that did not know about it.
-- 1. A sample revision updates the fee on the accepted order, so the order role needs the column right.
grant update(sample_fee_vnd) on app_private.orders to weavelink_orders;

-- 2. The sample fee is part of the order total (owner decision 2026-12-16).
alter table app_private.orders
  drop constraint orders_total_with_design_fee_check,
  add constraint orders_total_with_fees_check
    check (total_vnd = merchandise_subtotal_vnd - merge_discount_vnd + shipping_vnd + tax_vnd + design_fee_vnd + sample_fee_vnd);

-- 3. Allocating a design fee recomputes the total; keep the sample fee in it. Otherwise unchanged from 20261110135703.
create or replace function app_private.allocate_design_fee(p_design_request_id uuid,p_order_id uuid,p_quoted_fee_vnd bigint)
returns bigint language plpgsql security definer set search_path='' as $$
declare actor uuid; request_row record; order_row record; fee bigint:=0;
begin
  actor:=nullif(current_setting('app.order_actor',true),'')::uuid;
  if actor is null or p_quoted_fee_vnd is null or p_quoted_fee_vnd<0 then raise exception 'CUSTOMER_REQUIRED' using errcode='42501'; end if;
  select state,proposal_version,accepted_fee_version,accepted_fee_vnd,fee_order_id into request_row from app_private.design_requests
    where design_request_id=p_design_request_id and customer_id=actor for update;
  if not found or request_row.state<>'Delivered' then raise exception 'DESIGN_REQUEST_UNAVAILABLE' using errcode='42501'; end if;
  select o.total_vnd,d.source_design_request_id into order_row from app_private.orders o join app_private.designs d using(design_id)
    where o.order_id=p_order_id and o.customer_id=actor and d.customer_id=actor;
  if not found or order_row.source_design_request_id is distinct from p_design_request_id then raise exception 'ORDER_LINEAGE_MISMATCH' using errcode='42501'; end if;
  if request_row.fee_order_id is null and request_row.accepted_fee_version=request_row.proposal_version then fee:=coalesce(request_row.accepted_fee_vnd,0); end if;
  if p_quoted_fee_vnd<>fee then raise exception 'DESIGN_FEE_STALE' using errcode='23514'; end if;
  if fee>0 then
    update app_private.design_requests set fee_order_id=p_order_id,fee_allocation_version=accepted_fee_version,version=version+1,updated_at=now()
      where design_request_id=p_design_request_id and fee_order_id is null;
    update app_private.orders set design_fee_vnd=fee,total_vnd=merchandise_subtotal_vnd-merge_discount_vnd+shipping_vnd+tax_vnd+fee+sample_fee_vnd
      where order_id=p_order_id and customer_id=actor;
  end if;
  return fee;
end $$;
