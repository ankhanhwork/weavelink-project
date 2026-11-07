alter table app_private.design_requests add column if not exists accepted_by_user_id uuid references app_private.users(user_id) deferrable initially deferred;
alter table app_private.design_requests add column if not exists accepted_at timestamptz;
alter table app_private.design_requests add column if not exists fee_order_id uuid references app_private.orders(order_id) deferrable initially deferred;
alter table app_private.design_requests add column if not exists fee_allocation_version bigint;
grant update(accepted_by_user_id,accepted_at) on app_private.design_requests to weavelink_design;
drop policy if exists request_owner_accept_fee on app_private.design_requests;
create policy request_owner_accept_fee on app_private.design_requests for update to weavelink_design
 using(customer_id=(select nullif(current_setting('app.design_customer',true),'')::uuid) and state='FeeProposed' and accepted_fee_version is null)
 with check(customer_id=(select nullif(current_setting('app.design_customer',true),'')::uuid) and state in ('Approved','Assigned') and accepted_fee_version=proposal_version and accepted_fee_vnd=fee_vnd and accepted_by_user_id=(select nullif(current_setting('app.design_customer',true),'')::uuid) and accepted_at is not null);


create or replace function app_private.quote_design_fee(p_design_request_id uuid)
returns bigint language plpgsql security definer set search_path='' as $$
declare actor uuid; request_row record;
begin
  actor:=nullif(current_setting('app.order_actor',true),'')::uuid;
  if actor is null then raise exception 'CUSTOMER_REQUIRED' using errcode='42501'; end if;
  select state,proposal_version,accepted_fee_version,accepted_fee_vnd,fee_order_id
    into request_row from app_private.design_requests
    where design_request_id=p_design_request_id and customer_id=actor;
  if not found or request_row.state<>'Delivered' then raise exception 'DESIGN_REQUEST_UNAVAILABLE' using errcode='42501'; end if;
  if request_row.fee_order_id is null and request_row.accepted_fee_version=request_row.proposal_version then
    return coalesce(request_row.accepted_fee_vnd,0);
  end if;
  return 0;
end $$;

create or replace function app_private.allocate_design_fee(p_design_request_id uuid,p_order_id uuid,p_quoted_fee_vnd bigint)
returns bigint language plpgsql security definer set search_path='' as $$
declare actor uuid; request_row record; order_row record; fee bigint:=0;
begin
  actor:=nullif(current_setting('app.order_actor',true),'')::uuid;
  if actor is null or p_quoted_fee_vnd is null or p_quoted_fee_vnd<0 then raise exception 'CUSTOMER_REQUIRED' using errcode='42501'; end if;
  select state,proposal_version,accepted_fee_version,accepted_fee_vnd,fee_order_id
    into request_row from app_private.design_requests
    where design_request_id=p_design_request_id and customer_id=actor for update;
  if not found or request_row.state<>'Delivered' then raise exception 'DESIGN_REQUEST_UNAVAILABLE' using errcode='42501'; end if;
  select o.total_vnd,d.source_design_request_id into order_row
    from app_private.orders o join app_private.designs d using(design_id)
    where o.order_id=p_order_id and o.customer_id=actor and d.customer_id=actor;
  if not found or order_row.source_design_request_id is distinct from p_design_request_id then
    raise exception 'ORDER_LINEAGE_MISMATCH' using errcode='42501';
  end if;
  if request_row.fee_order_id is null and request_row.accepted_fee_version=request_row.proposal_version then
    fee:=coalesce(request_row.accepted_fee_vnd,0);
  end if;
  if p_quoted_fee_vnd<>fee then raise exception 'DESIGN_FEE_STALE' using errcode='23514'; end if;
  if fee>0 then
    update app_private.design_requests set fee_order_id=p_order_id,fee_allocation_version=accepted_fee_version,version=version+1,updated_at=now()
      where design_request_id=p_design_request_id and fee_order_id is null;
    update app_private.orders set design_fee_vnd=fee,total_vnd=merchandise_subtotal_vnd+shipping_vnd+tax_vnd+fee
      where order_id=p_order_id and customer_id=actor;
  end if;
  return fee;
end $$;

revoke all on function app_private.quote_design_fee(uuid) from public,anon,authenticated,service_role;
revoke all on function app_private.allocate_design_fee(uuid,uuid,bigint) from public,anon,authenticated,service_role;
grant execute on function app_private.quote_design_fee(uuid),app_private.allocate_design_fee(uuid,uuid,bigint) to weavelink_orders;
