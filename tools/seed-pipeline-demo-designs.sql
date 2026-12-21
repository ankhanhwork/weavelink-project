-- Synthetic final designs for the demo leads that sit in Proposal / Quotation, so their "Ready for quotation" is true to the rules
-- (an approved, in-scope, orderable design per request and a complete checklist). Idempotent: skips requests that already have a design.
-- Reuses the mockup image of an existing approved synthetic design; no new files are stored.
do $$
declare
  asset uuid; rec record; d_id uuid; v_id uuid; staff record; src text;
begin
  select m.asset_id into asset from app_private.design_version_mockups m
    join app_private.design_versions v on v.design_version_id=m.design_version_id and v.review_state='Approved' limit 1;
  if asset is null then raise exception 'no approved mockup to reuse'; end if;
  for rec in
    select c.consultation_id, c.customer_id, c.design_source, c.owner_staff_id, r.design_request_id, r.product_id, r.product_version_id
    from app_private.sales_consultations c
    join app_private.users u on u.user_id=c.customer_id and u.email like '%.invalid'
    join app_private.design_requests r on r.customer_id=c.customer_id and r.state='Delivered'
    where c.pipeline_stage='PROPOSAL_QUOTATION'
      and not exists(select 1 from app_private.designs d where d.source_design_request_id=r.design_request_id)
  loop
    select s.user_id into staff from app_private.staff_accounts s where s.staff_account_id=rec.owner_staff_id;
    src := case rec.design_source when 'CustomerProvided' then 'CustomerProvidedImport' else 'DonyDesign' end;
    d_id := gen_random_uuid(); v_id := gen_random_uuid();
    insert into app_private.designs(design_id,customer_id,product_id,source_design_request_id,status,current_version,shared_version)
      values(d_id,rec.customer_id,rec.product_id,rec.design_request_id,'Delivered',1,1);
    insert into app_private.design_versions(design_version_id,design_id,version,product_version_id,source,review_state,uploader_user_id,original_channel,change_note,configuration_json)
      values(v_id,d_id,1,rec.product_version_id,src,'Approved',staff.user_id,case src when 'DonyDesign' then 'Website' else 'Zalo' end,'Final design agreed with the customer','{}'::jsonb);
    insert into app_private.design_version_mockups(design_version_id,asset_id,back_asset_id,extra_asset_ids,both_sides) values(v_id,asset,null,'{}',false);
    insert into app_private.sales_lead_designs(consultation_id,design_id,design_scope,linked_by,linked_at) values(rec.consultation_id,d_id,'InScope',null,now()) on conflict do nothing; -- a trigger usually links the design already
    update app_private.sales_consultations set
      design_checklist='{"garment_type":true,"colours":true,"material":true,"logo_placement":true,"size_mix":true,"spec_notes":true}'::jsonb,
      design_readiness='ReadyForQuotation', ready_marked_by=rec.owner_staff_id, ready_marked_at=now()
      where consultation_id=rec.consultation_id;
  end loop;
end $$;
