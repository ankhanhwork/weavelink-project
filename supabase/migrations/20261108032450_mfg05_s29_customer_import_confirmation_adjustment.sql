create table app_private.customer_provided_confirmations (
  confirmation_id uuid primary key default gen_random_uuid(),
  design_version_id uuid not null unique references app_private.design_versions(design_version_id),
  confirmed_by_user_id uuid not null references app_private.users(user_id),
  confirmed_at timestamptz not null,
  original_channel text not null check(original_channel in ('Zalo','Email','Messenger','Phone','Meeting','Other')),
  staff_note text not null check(char_length(btrim(staff_note)) between 1 and 500),
  sales_interaction_id uuid references app_private.sales_interactions(interaction_id),
  idempotency_key uuid not null,
  created_at timestamptz not null default now()
);
alter table app_private.customer_provided_confirmations enable row level security;
revoke all on app_private.customer_provided_confirmations from public,anon,authenticated,service_role,weavelink_web,weavelink_auth,weavelink_design,weavelink_orders;

create or replace function app_private.staff_customer_design_context(p_token text,p_lead_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare ident record; staff_id uuid; lead app_private.sales_consultations; result jsonb;
begin
  select * into ident from app_private.resolve_session(p_token,'Staff');
  if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
  select staff_account_id into staff_id from app_private.staff_accounts where user_id=ident.user_id and status='Active' and role in ('Sales','SalesAdmin');
  if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  select * into lead from app_private.sales_consultations where consultation_id=p_lead_id and customer_model is not null and pipeline_stage not in ('CLOSED_WON','CLOSED_LOST') and (ident.capability='SalesAdmin' or owner_staff_id=staff_id);
  if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
  select jsonb_build_object('lead_id',lead.consultation_id,'customer_id',lead.customer_id,'customer_model',lead.customer_model,'product_interest',lead.product_interest,
    'requests',coalesce((select jsonb_agg(jsonb_build_object('request_id',r.design_request_id,'product_version_id',r.product_version_id,'product_id',r.product_id,'name',p.name,'state',r.state,'version',r.version) order by r.created_at desc) from app_private.design_requests r join app_private.product_versions p using(product_version_id) where r.customer_id=lead.customer_id and r.state in ('Assigned','InProgress')),'[]'),
    'designs',coalesce((select jsonb_agg(jsonb_build_object('design_id',d.design_id,'product_id',d.product_id,'name',pv.name,'status',d.status,'current_version',d.current_version,'source',(select v.source from app_private.design_versions v where v.design_id=d.design_id and v.version=d.current_version)) order by d.updated_at desc) from app_private.designs d join app_private.product_versions pv on pv.product_id=d.product_id and pv.version=(select p.current_version from app_private.products p where p.product_id=d.product_id) where d.customer_id=lead.customer_id and d.source_design_request_id is null),'[]'),
    'products',coalesce((select jsonb_agg(jsonb_build_object('product_id',p.product_id,'product_version_id',v.product_version_id,'name',v.name,
      'materials',(select coalesce(jsonb_agg(jsonb_build_object('label',m.material_label_snapshot,'id',m.material_profile_id)),'[]') from app_private.product_materials m where m.product_version_id=v.product_version_id),
      'methods',(select coalesce(jsonb_agg(jsonb_build_object('id',pm.print_method_id,'name',pm.name,'sides',(select coalesce(jsonb_agg(o.option_value),'[]') from app_private.product_options o where o.product_version_id=v.product_version_id and o.print_method_id=pm.print_method_id and o.option_type='PrintSide'))),'[]') from app_private.print_methods pm where exists(select 1 from app_private.product_options o where o.product_version_id=v.product_version_id and o.print_method_id=pm.print_method_id))) order by v.name)
      from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version where p.status='Published'),'[]')) into result;
  return result;
end $$;
revoke all on function app_private.staff_customer_design_context(text,uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.staff_customer_design_context(text,uuid) to weavelink_auth;
