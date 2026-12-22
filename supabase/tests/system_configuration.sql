-- Rollback-only: MFG-12 S49 configuration versions and S50 audit search (needs System Admin demo.user03 and Sales Admin demo.user01).
begin;
create function pg_temp.fails(p_sql text, p_state text, p_code text) returns void language plpgsql as $$
begin
  execute p_sql;
  raise exception 'expected % % from: %', p_state, p_code, p_sql;
exception when others then
  if sqlstate <> p_state or sqlerrm <> p_code then raise exception 'got % % instead of % % from: %', sqlstate, sqlerrm, p_state, p_code, p_sql; end if;
end $$;
do $$
declare admin uuid := (select user_id from app_private.users where email='demo.user03@example.invalid');
  sa uuid := (select user_id from app_private.users where email='demo.user01@example.invalid');
  cur jsonb := app_private.system_config_active(); v integer; r jsonb; good jsonb;
begin
  v := (cur->>'version')::int;
  good := jsonb_set(cur->'values', '{design_service_fee_vnd}', to_jsonb((cur->'values'->>'design_service_fee_vnd')::bigint + 1));
  perform pg_temp.fails(format('select app_private.system_config_read(%L)', sa), 'WL403', 'FORBIDDEN');
  perform pg_temp.fails(format('select app_private.system_config_save(%L,%s,%L,%L)', admin, v, '{"design_service_fee_vnd":0,"company_phone":null,"company_address":null}', 'x'), 'WL422', 'INVALID_INPUT');
  perform pg_temp.fails(format('select app_private.system_config_save(%L,%s,%L,%L)', admin, v, (good || '{"shipping_vnd":-1}')::text, 'x'), 'WL422', 'INVALID_INPUT');
  perform pg_temp.fails(format('select app_private.system_config_save(%L,%s,%L,%L)', admin, v - 1, good::text, 'x'), 'WL409', 'VERSION_CONFLICT');
  r := app_private.system_config_save(admin, v, good, 'test-cfg');
  if (r->>'version')::int <> v + 1 or app_private.suggested_design_fee() <> (good->>'design_service_fee_vnd')::bigint then raise exception 'save %', r; end if;
  if app_private.system_config_save(admin, v + 1, good, 'noop')->>'version' <> (v + 1)::text then raise exception 'no-op made a version'; end if;
  if not exists (select 1 from app_private.notifications n join app_private.outbox_events o on o.outbox_event_id = n.source_event_id
    where o.event_type = 'SystemConfigActivated' and o.payload_json->>'version' = (v + 1)::text and n.recipient_user_id = sa) then raise exception 'Sales Admin not notified'; end if;
  r := app_private.audit_search(admin, null, 'ConfigUpdate', null, 'SystemConfig', null, null, now() - interval '1 day', now() + interval '1 minute', 1, 20);
  if r->'events'->0->'details'->'keys' <> '["design_service_fee_vnd"]' then raise exception 'audit search %', r; end if;
  perform pg_temp.fails(format('select app_private.audit_search(%L,null,null,null,null,null,null,now(),now()-interval ''1 day'',1,20)', admin), 'WL422', 'INVALID_INPUT');
  perform pg_temp.fails(format('select app_private.audit_search(%L,null,null,null,null,null,null,now()-interval ''1 day'',now(),1,20)', sa), 'WL403', 'FORBIDDEN');
  good := good || '{"shipping_vnd":0,"smtp_secret_reference":"WEAVELINK_SMTP_REF_TEST"}';
  r := app_private.system_config_save(admin,v+1,good,'test-shipping');
  if app_private.quote_shipping_vnd() <> 0 or (r->'references'->>'smtp')::boolean is not true
     or r::text like '%WEAVELINK_SMTP_REF_TEST%' then raise exception 'shipping/reference redaction'; end if;
  r := app_private.system_config_save(admin,v+2,good || '{"smtp_secret_reference":null}','test-unbind');
  if (r->'references'->>'smtp')::boolean is not false then raise exception 'reference removal'; end if;
  -- Save and read are separate statements: the contacts function is stable and would still see the old snapshot.
  r := app_private.system_config_save(admin,v+3,(good - 'smtp_secret_reference') || '{"company_email":"public@example.invalid"}','test-email');
  if r->'values'->>'company_email' <> 'public@example.invalid' then raise exception 'public email save'; end if;
  if app_private.public_company_contacts()->>'email' <> 'public@example.invalid' then raise exception 'public email read'; end if;
  perform pg_temp.fails(format('select app_private.system_config_save(%L,%s,%L,%L)', admin, v + 4, ((good - 'smtp_secret_reference') || '{"company_email":"not an email"}')::text, 'x'), 'WL422', 'INVALID_INPUT');
  insert into app_private.audit_events(actor_id,target_type,target_id,action,outcome,severity,request_id,buyer_organization_id)
    values(admin,'SystemConfig',admin,'FilterTest','Succeeded','INFO','test-exact-org',sa);
  r := app_private.audit_search(admin,null,'FilterTest',null,null,admin,null,now()-interval '1 day',now()+interval '1 minute',1,20,sa);
  if (r->>'total')::integer<>1 then raise exception 'exact target/organization match'; end if;
  r := app_private.audit_search(admin,null,'FilterTest',null,null,admin,null,now()-interval '1 day',now()+interval '1 minute',1,20,admin);
  if (r->>'total')::integer<>0 then raise exception 'organization mismatch'; end if;
  if has_function_privilege('weavelink_catalog','app_private.system_config_save(uuid,integer,jsonb,text)','execute')
     or not has_function_privilege('weavelink_catalog','app_private.public_company_contacts()','execute')
     or not has_function_privilege('weavelink_design_admin','app_private.suggested_design_fee()','execute') then raise exception 'grants'; end if;
end $$;
rollback;
