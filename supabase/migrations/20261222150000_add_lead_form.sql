-- "+ Add lead" records what the Admin learns on the phone or Zalo: need, product, quantity, date, contact and source
-- (S27 section 3.1). The customer must still have an account (S27: manual leads).
alter table app_private.sales_consultations
  add column source text check(source in ('Hotline','Zalo','Facebook','Referral','WalkIn','Other')),
  add column organization_name text check(char_length(organization_name)<=200),
  add column contact_title text check(char_length(contact_title)<=100),
  add column contact_phone text check(contact_phone ~ '^[0-9+(). -]{8,20}$');

create function app_private.sales_add_lead(p_token text,p_body jsonb,p_key uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare f jsonb := coalesce(p_body->'fields','{}'::jsonb); ident record; lead app_private.sales_consultations; replayed boolean; v_sum text; v_date date;
begin
  select * into ident from app_private.resolve_session(p_token,'Staff');
  if ident.user_id is null then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
  replayed := exists(select 1 from app_private.sales_commands where actor_id=ident.user_id and command_key=p_key);
  -- Creation keeps every existing rule (Sales Admin only, one open lead, matching customer type).
  perform app_private.sales_pipeline(p_token,'create',jsonb_build_object('customer_id',p_body->>'customer_id','customer_model',p_body->>'customer_model'),p_key);
  select * into lead from app_private.sales_consultations where customer_id=(p_body->>'customer_id')::uuid and pipeline_stage not in ('CLOSED_WON','CLOSED_LOST') for update;
  if replayed then return to_jsonb(lead); end if;
  v_sum := btrim(coalesce(f->>'requirement_summary',''));
  v_date := nullif(f->>'requested_deadline','')::date;
  if char_length(v_sum) not between 10 and 200 or char_length(coalesce(f->>'product_interest',''))>200
     or v_date<(now() at time zone 'Asia/Ho_Chi_Minh')::date or nullif(f->>'source','') is null then
    raise exception 'INVALID_LEAD_FIELDS' using errcode='23514';
  end if;
  update app_private.sales_consultations set requirement_summary=v_sum,
    product_interest=nullif(btrim(coalesce(f->>'product_interest','')),''),
    estimated_quantity=nullif(f->>'estimated_quantity','')::integer,
    requested_deadline=v_date, source=f->>'source',
    organization_name=nullif(btrim(coalesce(f->>'organization_name','')),''),
    contact_title=nullif(btrim(coalesce(f->>'contact_title','')),''),
    contact_phone=nullif(btrim(coalesce(f->>'contact_phone','')),'')
  where consultation_id=lead.consultation_id returning * into lead;
  if nullif(f->>'sales_user_id','') is not null then
    perform app_private.sales_pipeline(p_token,'assign',jsonb_build_object('consultation_id',lead.consultation_id,'expected_version',lead.version,'sales_user_id',f->>'sales_user_id'),gen_random_uuid());
    select * into lead from app_private.sales_consultations where consultation_id=lead.consultation_id;
  end if;
  return to_jsonb(lead);
end $$;
revoke all on function app_private.sales_add_lead(text,jsonb,uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.sales_add_lead(text,jsonb,uuid) to weavelink_auth;

-- The card shows what was typed, when no order or design request has it.
do $$
declare def text; patched text;
begin
  def := pg_get_functiondef('app_private.sales_case_cards(uuid,text,uuid,boolean)'::regprocedure);
  patched := replace(def, $a$'phone',coalesce(o.contact_phone,$a$, $b$'organization_name',c.organization_name,
   'phone',coalesce(o.contact_phone,c.contact_phone,$b$);
  patched := replace(patched, $a$'contact_title',(select$a$, $b$'contact_title',coalesce(c.contact_title,(select$b$);
  patched := replace(patched, $a$order by p.created_at desc limit 1),$a$, $b$order by p.created_at desc limit 1)),$b$);
  if patched = def then raise exception 'card anchors not found'; end if;
  execute patched;
end $$;
