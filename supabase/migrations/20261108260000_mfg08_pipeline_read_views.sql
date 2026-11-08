create or replace function app_private.sales_pipeline_search(p_token_hash text,p_stage text default null,p_model text default null,p_search text default null,p_page integer default 1)
returns jsonb language plpgsql security definer set search_path='' as $$
declare ident record; staff uuid; result jsonb; total integer;
begin
 select * into ident from app_private.resolve_session(p_token_hash,'Staff');
 if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 select staff_account_id into staff from app_private.staff_accounts where user_id=ident.user_id and status='Active' and role in ('Sales','SalesAdmin');
 if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 if p_page not between 1 and 10000 or (p_stage is not null and p_stage not in ('LEAD_IN','ASSIGNED','CONTACTED','QUALIFIED','DESIGN_CONSULTATION','PROPOSAL_QUOTATION','NEGOTIATION','CLOSED_WON','CLOSED_LOST')) or (p_model is not null and p_model not in ('BusinessBuyer','ResellerShop')) or char_length(coalesce(p_search,''))>100 then raise exception 'INVALID_FILTER' using errcode='22023'; end if;
 select count(*)::integer into total from app_private.sales_consultations c join app_private.users u on u.user_id=c.customer_id where (ident.capability='SalesAdmin' or (c.owner_staff_id=staff and c.pipeline_stage<>'LEAD_IN')) and (p_stage is null or c.pipeline_stage=p_stage) and (p_model is null or c.customer_model=p_model) and (nullif(btrim(p_search),'') is null or u.full_name ilike '%'||btrim(p_search)||'%');
 select coalesce(jsonb_agg(to_jsonb(x) order by x.updated_at desc,x.consultation_id),'[]') into result from (select c.consultation_id,c.customer_id,u.full_name,c.customer_model,c.pipeline_stage,c.owner_staff_id,c.version,c.updated_at from app_private.sales_consultations c join app_private.users u on u.user_id=c.customer_id where (ident.capability='SalesAdmin' or (c.owner_staff_id=staff and c.pipeline_stage<>'LEAD_IN')) and (p_stage is null or c.pipeline_stage=p_stage) and (p_model is null or c.customer_model=p_model) and (nullif(btrim(p_search),'') is null or u.full_name ilike '%'||btrim(p_search)||'%') order by c.updated_at desc,c.consultation_id limit 12 offset (p_page-1)*12) x;
 return jsonb_build_object('leads',result,'total',total,'page',p_page,'page_size',12,'can_assign',ident.capability='SalesAdmin',
  'sales',case when ident.capability='SalesAdmin' then coalesce((select jsonb_agg(jsonb_build_object('user_id',s.user_id,'full_name',u.full_name)) from app_private.staff_accounts s join app_private.users u on u.user_id=s.user_id where s.role='Sales' and s.status='Active' and u.active),'[]') else '[]' end,
  'customers',case when ident.capability='SalesAdmin' then coalesce((select jsonb_agg(jsonb_build_object('user_id',x.user_id,'full_name',x.full_name)) from (select distinct u.user_id,u.full_name from app_private.users u join app_private.design_requests r on r.customer_id=u.user_id where u.active and not exists(select 1 from app_private.sales_consultations c where c.customer_id=u.user_id and c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST')) limit 100) x),'[]') else '[]' end);
end $$;
revoke all on function app_private.sales_pipeline_search(text,text,text,text,integer) from public,anon,authenticated,service_role;
grant execute on function app_private.sales_pipeline_search(text,text,text,text,integer) to weavelink_auth;

create or replace function app_private.sales_lead_detail(p_token_hash text,p_consultation_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare ident record; staff uuid; c app_private.sales_consultations; result jsonb;
begin
 select * into ident from app_private.resolve_session(p_token_hash,'Staff');
 if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 select staff_account_id into staff from app_private.staff_accounts where user_id=ident.user_id and status='Active' and role in ('Sales','SalesAdmin');
 select * into c from app_private.sales_consultations where consultation_id=p_consultation_id;
 if not found or (ident.capability='Sales' and (c.owner_staff_id<>staff or c.pipeline_stage='LEAD_IN')) then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
 return jsonb_build_object('lead',to_jsonb(c),'interactions',coalesce((select jsonb_agg(to_jsonb(i) order by i.occurred_at desc) from (select interaction_id,occurred_at,interaction_type,channel,summary from app_private.sales_interactions where consultation_id=c.consultation_id order by occurred_at desc limit 50) i),'[]'),
  'notes',coalesce((select jsonb_agg(to_jsonb(n) order by n.pinned desc,n.created_at desc) from app_private.sales_notes n where n.consultation_id=c.consultation_id),'[]'),
  'reviews',coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at desc) from app_private.sales_admin_reviews r where r.consultation_id=c.consultation_id),'[]'));
end $$;
revoke all on function app_private.sales_lead_detail(text,uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.sales_lead_detail(text,uuid) to weavelink_auth;
