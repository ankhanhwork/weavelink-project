-- Staff plan 1.6 (S27 §3.11, D-01, D-07): lead designs, In scope / Dropped and the Mark ready for quotation gate.
-- Rollback-only; uses a synthetic Sales Admin session and the first open lead that has linked designs.
begin;
do $$
declare admin uuid; tok text:=repeat('c',64); lead uuid; d1 uuid; v bigint; st text; n int;
  stage_now text;
begin
  select user_id into admin from app_private.staff_accounts where 'SalesAdmin'=any(roles) and status='Active' limit 1;
  insert into app_private.sessions(user_id,token_hash,idle_expires_at,absolute_expires_at,created_at) values(admin,'Staff:'||tok,now()+interval '10 minutes',now()+interval '1 hour',now());
  select l.consultation_id into lead from app_private.sales_lead_designs l join app_private.sales_consultations c using(consultation_id) where c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST','LEAD_IN') limit 1;
  if lead is null then raise exception 'Fixture missing: an owned open lead with linked designs'; end if;
  update app_private.sales_consultations set pipeline_stage='DESIGN_CONSULTATION',customer_model=coalesce(customer_model,'BusinessBuyer'),design_source='CustomerProvided',design_checklist='{}',technical_adjustment_required=false,design_readiness='NotReady',version=version+1 where consultation_id=lead;

  -- A customer's own S20 design joins only when linked; another customer's design cannot be linked.
  select d.design_id into d1 from app_private.designs d join app_private.sales_consultations c on c.customer_id=d.customer_id where c.consultation_id=lead
    and not exists(select 1 from app_private.sales_lead_designs l where l.design_id=d.design_id and l.consultation_id=lead) limit 1;
  if d1 is not null then
    select version into v from app_private.sales_consultations where consultation_id=lead;
    perform app_private.sales_design_consultation(tok,'link_design',lead,v,jsonb_build_object('design_id',d1));
    if not exists(select 1 from app_private.sales_lead_designs where consultation_id=lead and design_id=d1 and design_scope='InScope' and linked_by is not null) then raise exception 'Linked S20 design must be In scope'; end if;
  end if;
  select d.design_id into d1 from app_private.designs d join app_private.sales_consultations c on c.consultation_id=lead where d.customer_id<>c.customer_id limit 1;
  select version into v from app_private.sales_consultations where consultation_id=lead;
  begin perform app_private.sales_design_consultation(tok,'link_design',lead,v,jsonb_build_object('design_id',d1)); raise exception 'Foreign design must not link';
  exception when no_data_found then null; end;
  -- A Sales who does not own the lead cannot reach it (same answer as a missing lead).
  update app_private.sessions set user_id=(select user_id from app_private.staff_accounts where roles=array['Sales'] and status='Active' and staff_account_id<>(select owner_staff_id from app_private.sales_consultations where consultation_id=lead) limit 1) where token_hash='Staff:'||tok;
  begin perform app_private.sales_design_consultation(tok,'mark_ready',lead,v); raise exception 'Other Sales must not reach the lead';
  exception when no_data_found then null; end;
  update app_private.sessions set user_id=admin where token_hash='Staff:'||tok;

  -- Drop every design: the gate needs at least one In scope design.
  for d1 in select design_id from app_private.sales_lead_designs where consultation_id=lead and design_scope='InScope' loop
    select version into v from app_private.sales_consultations where consultation_id=lead;
    perform app_private.sales_design_consultation(tok,'drop_design',lead,v,jsonb_build_object('design_id',d1));
  end loop;
  select version into v from app_private.sales_consultations where consultation_id=lead;
  begin perform app_private.sales_design_consultation(tok,'mark_ready',lead,v); raise exception 'All dropped must fail';
  exception when check_violation then if sqlerrm<>'NO_DESIGN_IN_SCOPE' then raise; end if; end;
  -- Dropping twice is a conflict, not a silent success.
  begin perform app_private.sales_design_consultation(tok,'drop_design',lead,v,jsonb_build_object('design_id',d1)); raise exception 'Double drop must fail';
  exception when serialization_failure then null; end;

  -- Restore one orderable design (or any design and expect the eligibility error).
  select design_id into d1 from app_private.sales_lead_designs where consultation_id=lead order by app_private.design_orderable(design_id) desc limit 1;
  perform app_private.sales_design_consultation(tok,'restore_design',lead,v,jsonb_build_object('design_id',d1));
  select version into v from app_private.sales_consultations where consultation_id=lead;
  if not app_private.design_orderable(d1) then
    begin perform app_private.sales_design_consultation(tok,'mark_ready',lead,v); raise exception 'Ineligible design must fail';
    exception when check_violation then if sqlerrm<>'DESIGN_NOT_ELIGIBLE' then raise; end if; end;
    -- Fixture only (rolled back): the products are guarded, so stub the S30 rule to exercise the remaining gates.
    execute $f$create or replace function app_private.design_orderable(p_design uuid) returns boolean language sql stable set search_path='' as 'select true'$f$;
    if not app_private.design_orderable(d1) then raise exception 'Fixture could not make design orderable'; end if;
  end if;

  perform app_private.sales_design_consultation(tok,'set_technical',lead,v,'{"required":true,"reason":"Logo needs vectorising"}');
  select version into v from app_private.sales_consultations where consultation_id=lead;
  begin perform app_private.sales_design_consultation(tok,'mark_ready',lead,v); raise exception 'Open technical adjustment must fail';
  exception when check_violation then if sqlerrm<>'TECHNICAL_ADJUSTMENT_OPEN' then raise; end if; end;
  perform app_private.sales_design_consultation(tok,'set_technical',lead,v,'{"required":false}');
  select version into v from app_private.sales_consultations where consultation_id=lead;
  perform app_private.sales_design_consultation(tok,'set_checklist',lead,v,'{"items":{"garment_type":true,"colours":true,"material":true,"logo_placement":true,"size_mix":true}}');
  select version into v from app_private.sales_consultations where consultation_id=lead;
  begin perform app_private.sales_design_consultation(tok,'mark_ready',lead,v); raise exception 'Incomplete checklist must fail';
  exception when check_violation then if sqlerrm<>'CHECKLIST_INCOMPLETE' then raise; end if; end;
  begin perform app_private.sales_design_consultation(tok,'set_checklist',lead,v,'{"items":{"fabric":true}}'); raise exception 'Other model keys must fail';
  exception when check_violation then null; end;
  perform app_private.sales_design_consultation(tok,'set_checklist',lead,v,'{"items":{"spec_notes":true}}');
  select version into v from app_private.sales_consultations where consultation_id=lead;
  begin perform app_private.sales_design_consultation(tok,'mark_ready',lead,v-1); raise exception 'Stale version must fail';
  exception when serialization_failure then null; end;
  perform app_private.sales_design_consultation(tok,'mark_ready',lead,v);
  if (select design_readiness from app_private.sales_consultations where consultation_id=lead)<>'ReadyForQuotation' then raise exception 'Gate met must mark ready'; end if;

  -- A newly shared version of an In scope design returns readiness to not ready (badge only, stage unchanged).
  update app_private.designs set shared_version=coalesce(shared_version,0)+1,updated_at=now() where design_id=d1;
  select design_readiness,pipeline_stage into st,stage_now from app_private.sales_consultations where consultation_id=lead;
  if st<>'NotReady' or stage_now<>'DESIGN_CONSULTATION' then raise exception 'Sharing must reset readiness only, got % %',st,stage_now; end if;
end $$;
select 'PASS' result;
rollback;
