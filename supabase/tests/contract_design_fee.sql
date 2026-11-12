-- Rollback-only: a fee-bearing design-service order can receive a contract; a fee above the total is rejected.
begin;
create temp table r(k text,v text);
do $$ declare ord record; smp record; begin
 select x.* into ord from app_private.orders x join app_private.designs d using(design_id) where d.source_design_request_id is not null and x.design_fee_vnd>0 and x.status='PendingContract' limit 1;
 if ord.order_id is null then raise exception 'Fee-bearing PendingContract order fixture required'; end if;
 select * into smp from app_private.order_samples where order_id=ord.order_id and status='Approved' order by cycle desc limit 1;
 insert into app_private.order_contracts(contract_id,order_id,version,template_code,content,content_sha256,deposit_percent,contract_total_vnd,consent_text_version,status,sample_cycle,approved_sample_id,design_fee_vnd)
  values(gen_random_uuid(),ord.order_id,(select coalesce(max(version),0)+1 from app_private.order_contracts where order_id=ord.order_id),'CLASSROOM_DEMO_V1','{}'::jsonb,repeat('a',64),50,ord.total_vnd,'MVP-2026-1','Ready',coalesce(smp.cycle,1),smp.sample_id,ord.design_fee_vnd);
 begin
  insert into app_private.order_contracts(contract_id,order_id,version,template_code,content,content_sha256,deposit_percent,contract_total_vnd,consent_text_version,status,sample_cycle,approved_sample_id,design_fee_vnd)
   values(gen_random_uuid(),ord.order_id,99,'CLASSROOM_DEMO_V1','{}'::jsonb,repeat('b',64),50,1000,'MVP-2026-1','Ready',coalesce(smp.cycle,1),smp.sample_id,5000);
  raise exception 'Fee above total accepted';
 exception when check_violation then null; end;
end $$;
rollback;
