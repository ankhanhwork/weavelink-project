-- Owner decision 2026-12-20: Staff keep recording the agreed print side, so a design-service version reports it again.
create or replace function app_private.design_version_spec(p_design_version_id uuid)
returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('material',v.configuration_json->>'material','color',v.configuration_json->>'color',
    'print_method',(select m.name from app_private.print_methods m where m.print_method_id::text=v.configuration_json->>'print_method'),
    'sides',coalesce((select jsonb_agg(distinct p.side) from app_private.design_placements p where p.design_version_id=v.design_version_id),'[]'))
  from app_private.design_versions v join app_private.designs d using(design_id)
  where v.design_version_id=p_design_version_id
    and (current_setting('app.order_role',true) in ('Sales','SalesAdmin')
      or d.customer_id::text in (current_setting('app.order_actor',true),current_setting('app.design_customer',true)));
$$;
