create or replace function app_private.sales_lead_detail(p_token_hash text,p_consultation_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare ident record; staff uuid; c app_private.sales_consultations;
begin
 select * into ident from app_private.resolve_session(p_token_hash,'Staff');
 if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 select staff_account_id into staff from app_private.staff_accounts where user_id=ident.user_id and status='Active' and role in ('Sales','SalesAdmin');
 select * into c from app_private.sales_consultations where consultation_id=p_consultation_id;
 if not found or (ident.capability='Sales' and (c.owner_staff_id<>staff or c.pipeline_stage='LEAD_IN')) then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
 return jsonb_build_object('lead',to_jsonb(c),
  'design_requests',coalesce((select jsonb_agg(jsonb_build_object('request_id',r.design_request_id,'state',r.state,'version',r.version,'requirements',r.requirements) order by r.created_at desc) from app_private.design_requests r where r.customer_id=c.customer_id and r.state in ('Assigned','InProgress')),'[]'),
  'interactions',coalesce((select jsonb_agg(to_jsonb(i) order by i.occurred_at desc) from (select interaction_id,occurred_at,interaction_type,channel,summary from app_private.sales_interactions where consultation_id=c.consultation_id order by occurred_at desc limit 50) i),'[]'),
  'notes',coalesce((select jsonb_agg(to_jsonb(n) order by n.pinned desc,n.created_at desc) from app_private.sales_notes n where n.consultation_id=c.consultation_id),'[]'),
  'reviews',coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at desc) from app_private.sales_admin_reviews r where r.consultation_id=c.consultation_id),'[]'));
end $$;
revoke all on function app_private.sales_lead_detail(text,uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.sales_lead_detail(text,uuid) to weavelink_auth;
