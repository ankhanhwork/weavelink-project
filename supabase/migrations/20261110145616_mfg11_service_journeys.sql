-- MFG-11 §5.3 design-service template. A committed design request is the service intent; its lineage is
-- followed only through explicit FKs (request -> designs -> approvals/quotes/orders). Aggregate-safe facts,
-- no requirements text, names or contact data. Sales Admin only; read-only.
create function app_private.analytics_service_journeys(p_start timestamptz,p_end timestamptz,p_product uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=nullif(current_setting('app.order_actor',true),'')::uuid; result jsonb;
begin
  if actor is null or current_setting('app.order_role',true) is distinct from 'SalesAdmin' or not exists(
    select 1 from app_private.staff_accounts s where s.user_id=actor and s.role='SalesAdmin' and s.status='Active') then
    raise exception 'ANALYTICS_NOT_AUTHORIZED' using errcode='42501';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'journey_id',r.design_request_id,'entry_at',r.created_at,'product_id',r.product_id,
    'complexity',r.complexity,'state',r.state,'assigned',r.assignee_staff_id is not null,'fee_accepted',r.accepted_at is not null,
    -- Simple: assessment is approval; Complex: approval is the customer's fee acceptance.
    'approved_at',(select min(e.created_at) from app_private.outbox_events e where e.source_module='MFG-05' and e.source_entity_type='DesignRequest'
      and e.source_entity_id=r.design_request_id and e.created_at<=statement_timestamp()
      and e.event_type=case r.complexity when 'Simple' then 'DesignRequestAssessed' when 'Complex' then 'DesignFeeAccepted' end),
    'delivered_at',(select min(a.approved_at) from app_private.customer_approvals a join app_private.design_versions v using(design_version_id)
      join app_private.designs d using(design_id) where d.source_design_request_id=r.design_request_id and a.approved_at<=statement_timestamp()),
    'checkout_at',(select min(q.created_at) from app_private.order_quotes q join app_private.designs d using(design_id)
      where d.source_design_request_id=r.design_request_id and q.quote_purpose is distinct from 'SampleRevision' and q.created_at<=statement_timestamp()),
    'orders',coalesce((select jsonb_agg(jsonb_build_object('order_id',o.order_id,'created_at',o.created_at) order by o.created_at,o.order_id)
      from app_private.orders o join app_private.designs d using(design_id) where d.source_design_request_id=r.design_request_id and o.created_at<=statement_timestamp()),'[]'::jsonb)
  ) order by r.created_at,r.design_request_id),'[]'::jsonb) into result
  from (select * from app_private.design_requests where created_at>=p_start and created_at<p_end and created_at<=statement_timestamp()
    and (p_product is null or product_id=p_product) order by created_at,design_request_id limit 10001) r;
  return result;
end $$;
revoke all on function app_private.analytics_service_journeys(timestamptz,timestamptz,uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.analytics_service_journeys(timestamptz,timestamptz,uuid) to weavelink_orders;
