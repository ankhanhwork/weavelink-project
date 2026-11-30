-- Staff plan 1.2 (S27 §3.11 Design Consultation Summary; MFG-08 FR-002/FR-006; MFG-05 is the source of truth).
-- The lead detail lists every DesignRequest linked to this lead (1.1 consultation_id), from Submitted to its end state,
-- with product, requirements, the customer's requested deadline, assessment, fee, Dony's committed due date and the
-- designs it produced. The pipeline list shows how many linked requests await assessment so a new one is visible at once.
-- Authorization is unchanged: Sales Admin sees every lead; Sales sees only its own leads outside Lead In.

create or replace function app_private.sales_lead_detail(p_token_hash text, p_consultation_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare ident record; staff uuid; c app_private.sales_consultations;
begin
 select * into ident from app_private.resolve_session(p_token_hash,'Staff');
 if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 select staff_account_id into staff from app_private.staff_accounts where user_id=ident.user_id and status='Active' and roles && array['Sales','SalesAdmin']::text[];
 select * into c from app_private.sales_consultations where consultation_id=p_consultation_id;
 if not found or (ident.capability='Sales' and (c.owner_staff_id<>staff or c.pipeline_stage='LEAD_IN')) then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
 return jsonb_build_object('lead',to_jsonb(c),
  'design_requests',coalesce((select jsonb_agg(jsonb_build_object(
     'request_id',r.design_request_id,'state',r.state,'version',r.version,'created_at',r.created_at,'updated_at',r.updated_at,
     'product_id',r.product_id,'product_name',pv.name,'requirements',r.requirements,'requested_deadline',r.requested_deadline,
     'complexity',r.complexity,'rationale',r.rationale,'rejection_reason',r.rejection_reason,
     'fee_vnd',r.fee_vnd,'proposal_version',r.proposal_version,'accepted_fee_vnd',r.accepted_fee_vnd,'accepted_fee_version',r.accepted_fee_version,'accepted_at',r.accepted_at,
     'committed_due_at',r.committed_due_at,'assignee_name',au.full_name,
     'designs',coalesce((select jsonb_agg(jsonb_build_object('design_id',d.design_id,'status',d.status,'current_version',d.current_version,'shared_version',d.shared_version,'updated_at',d.updated_at) order by d.created_at)
        from app_private.designs d where d.source_design_request_id=r.design_request_id),'[]'))
     order by r.created_at desc)
   from app_private.design_requests r
   join app_private.product_versions pv on pv.product_version_id=r.product_version_id
   left join app_private.staff_accounts sa on sa.staff_account_id=r.assignee_staff_id
   left join app_private.users au on au.user_id=sa.user_id
   where r.consultation_id=c.consultation_id),'[]'),
  'interactions',coalesce((select jsonb_agg(to_jsonb(i) order by i.occurred_at desc) from (select interaction_id,occurred_at,interaction_type,channel,summary from app_private.sales_interactions where consultation_id=c.consultation_id order by occurred_at desc limit 50) i),'[]'),
  'notes',coalesce((select jsonb_agg(to_jsonb(n) order by n.pinned desc,n.created_at desc) from app_private.sales_notes n where n.consultation_id=c.consultation_id),'[]'),
  'reviews',coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at desc) from app_private.sales_admin_reviews r where r.consultation_id=c.consultation_id),'[]'));
end $$;

-- Same list as before plus per-lead request counts (no new filters yet: those belong to item 1.5).
create or replace function app_private.sales_pipeline_search(p_token_hash text, p_stage text default null, p_model text default null, p_search text default null, p_page integer default 1) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare ident record; staff uuid; result jsonb; total integer;
begin
 select * into ident from app_private.resolve_session(p_token_hash,'Staff');
 if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 select staff_account_id into staff from app_private.staff_accounts where user_id=ident.user_id and status='Active' and roles && array['Sales','SalesAdmin']::text[];
 if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 if p_page not between 1 and 10000 or (p_stage is not null and p_stage not in ('LEAD_IN','ASSIGNED','CONTACTED','QUALIFIED','DESIGN_CONSULTATION','PROPOSAL_QUOTATION','NEGOTIATION','CLOSED_WON','CLOSED_LOST')) or (p_model is not null and p_model not in ('BusinessBuyer','ResellerShop')) or char_length(coalesce(p_search,''))>100 then raise exception 'INVALID_FILTER' using errcode='22023'; end if;
 select count(*)::integer into total from app_private.sales_consultations c join app_private.users u on u.user_id=c.customer_id where (ident.capability='SalesAdmin' or (c.owner_staff_id=staff and c.pipeline_stage<>'LEAD_IN')) and (p_stage is null or c.pipeline_stage=p_stage) and (p_model is null or c.customer_model=p_model) and (nullif(btrim(p_search),'') is null or u.full_name ilike '%'||btrim(p_search)||'%');
 select coalesce(jsonb_agg(to_jsonb(x) order by x.updated_at desc,x.consultation_id),'[]') into result from (
   select c.consultation_id,c.customer_id,u.full_name,c.customer_model,c.pipeline_stage,c.owner_staff_id,c.version,c.updated_at,
     (select count(*)::integer from app_private.design_requests r where r.consultation_id=c.consultation_id) as request_count,
     (select count(*)::integer from app_private.design_requests r where r.consultation_id=c.consultation_id and r.state in ('Submitted','UnderReview')) as requests_awaiting_assessment,
     (select max(r.created_at) from app_private.design_requests r where r.consultation_id=c.consultation_id) as last_request_at
   from app_private.sales_consultations c join app_private.users u on u.user_id=c.customer_id
   where (ident.capability='SalesAdmin' or (c.owner_staff_id=staff and c.pipeline_stage<>'LEAD_IN')) and (p_stage is null or c.pipeline_stage=p_stage) and (p_model is null or c.customer_model=p_model) and (nullif(btrim(p_search),'') is null or u.full_name ilike '%'||btrim(p_search)||'%')
   order by c.updated_at desc,c.consultation_id limit 12 offset (p_page-1)*12) x;
 return jsonb_build_object('leads',result,'total',total,'page',p_page,'page_size',12,'can_assign',ident.capability='SalesAdmin',
  'sales',case when ident.capability='SalesAdmin' then coalesce((select jsonb_agg(jsonb_build_object('user_id',s.user_id,'full_name',u.full_name)) from app_private.staff_accounts s join app_private.users u on u.user_id=s.user_id where 'Sales' = any(s.roles) and s.status='Active' and u.active),'[]') else '[]' end,
  'customers',case when ident.capability='SalesAdmin' then coalesce((select jsonb_agg(jsonb_build_object('user_id',x.user_id,'full_name',x.full_name)) from (select distinct u.user_id,u.full_name from app_private.users u join app_private.design_requests r on r.customer_id=u.user_id where u.active and not exists(select 1 from app_private.sales_consultations c where c.customer_id=u.user_id and c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST')) limit 100) x),'[]') else '[]' end);
end $$;
