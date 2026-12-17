-- Owner decisions 2026-12-16:
-- 1. The Customer declares Business Buyer / Reseller Shop / Individual on a design request; an unclassified lead takes
--    that model and Sales Admin may still reclassify it.
-- 2. Physical sample: required and free from 50 garments; below 50 it is optional and costs one garment at the
--    10–49 tier price (with the order's material and print surcharges). The first sample revision is free; each later
--    revision adds the same fee. The fee is an order line (no separate payment), like the design fee.
-- 3. A separate contract template for Individual buyers.

alter table app_private.design_requests
  add column buyer_type text check (buyer_type in ('BusinessBuyer','ResellerShop','Individual'));

create or replace function app_private.design_request_declared_model() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  update app_private.sales_consultations set customer_model=new.buyer_type, version=version+1, updated_at=now()
   where consultation_id=new.consultation_id and customer_model is null;
  return null;
end $$;
revoke all on function app_private.design_request_declared_model() from public;
create trigger design_request_declared_model after insert on app_private.design_requests
  for each row when (new.buyer_type is not null) execute function app_private.design_request_declared_model();

alter table app_private.order_quotes
  add column sample_choice text check (sample_choice in ('Required','Requested','Skipped')),
  add column sample_fee_vnd bigint not null default 0 check (sample_fee_vnd >= 0);
alter table app_private.orders
  add column sample_choice text not null default 'Required' check (sample_choice in ('Required','Requested','Skipped')),
  add column sample_fee_vnd bigint not null default 0 check (sample_fee_vnd >= 0);
alter table app_private.order_contracts
  add column sample_fee_vnd bigint not null default 0 check (sample_fee_vnd >= 0);

do $$
declare id uuid := md5('contract-template:individual')::uuid;
begin
  insert into app_private.contract_templates(template_id,name,status,latest_version,active_version,version,published_at)
  values (id,'Điều khoản đặt may cho khách cá nhân','Active',1,1,1,now());
  insert into app_private.contract_template_versions(template_id,version,name,body)
  values (id,1,'Điều khoản đặt may cho khách cá nhân',
'Điều khoản này áp dụng cho đơn {{order.id}} giữa Dony và khách cá nhân {{buyer.legal_name}}.
Sản phẩm: {{product.name}}, may theo thiết kế {{order.design_version_id}}.
Tổng giá trị đơn {{order.total_vnd}}.
Tạm ứng {{order.deposit_percent}} là {{order.deposit_due_vnd}}, thanh toán sau khi xác nhận điều khoản. Số còn lại: {{order.balance_due_rule}}.
Hàng được giao tới: {{shipping_address}}.
Người xác nhận: {{customer.full_name}}.');
end $$;
