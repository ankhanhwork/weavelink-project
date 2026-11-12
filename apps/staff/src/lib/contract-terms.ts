import "server-only";
import type {PoolClient} from "pg";
import {ProductError,uuid} from "./product-input.ts";
import type {TemplatePlaceholder} from "../../../../packages/domain/orders/contract-template.ts";
import {depositDueVnd,BALANCE_DUE_DAYS,RECEIPT_AUTO_CONFIRM_DAYS} from "../../../../packages/domain/orders/model.ts";

// MFG-09 BR-003: placeholder values come only from the stored order snapshot, its approved sample and the account name.
const vnd=(n:unknown)=>`${Number(n??0).toLocaleString("vi-VN")} VND`;
export async function templateValues(client:PoolClient,o:Record<string,any>,sample:{sample_id:string;cycle:number}|null):Promise<Partial<Record<TemplatePlaceholder,string>>>{
 const [customer,request]=await Promise.all([
  client.query("select full_name from app_private.users where user_id=$1",[o.customer_id]),
  client.query("select app_private.order_source_design_request($1) id",[o.order_id])]);
 const total=Number(o.contract_total_vnd??o.total_vnd),deposit=depositDueVnd(total,Number(o.deposit_percent??50));
 return {"order.id":o.order_number,"order.total_vnd":vnd(total),"order.merchandise_vnd":vnd(o.merchandise_subtotal_vnd),"order.shipping_vnd":vnd(o.shipping_vnd),"order.tax_vnd":vnd(o.tax_vnd),
  "order.discount_vnd":vnd(o.merge_discount_vnd),"order.design_fee_vnd":vnd(o.design_fee_vnd),"order.deposit_percent":`${Number(o.deposit_percent??50)}%`,"order.deposit_due_vnd":vnd(deposit),
  "order.balance_due_rule":`${vnd(total-deposit)}, đến hạn ${BALANCE_DUE_DAYS} ngày lịch sau khi khách xác nhận đã nhận hàng hoặc hệ thống tự xác nhận ${RECEIPT_AUTO_CONFIRM_DAYS} ngày sau khi Dony xác minh giao hàng`,
  "order.approved_sample_id":sample?`${sample.sample_id} (chu kỳ ${sample.cycle})`:"",
  "order.design_version_id":o.design_version_id,"order.source_design_request_id":request.rows[0]?.id??"",
  "customer.full_name":customer.rows[0]?.full_name??"","buyer.legal_name":o.buyer_legal_name,"buyer.tax_id":o.buyer_tax_id,"buyer.type":o.buyer_type,
  "product.name":`${o.product_name_snapshot} · ${o.sku_snapshot}`,"shipping_address":[o.address_line,o.ward,o.province,o.country].filter(Boolean).join(", ")};
}

/** FR-001/FR-003: the chosen template must be Active and the caller must have reviewed its current published version. */
export async function activeTemplateVersion(client:PoolClient,templateId:unknown,templateVersion:unknown){
 if(typeof templateId!=="string"||!uuid.test(templateId)||!Number.isSafeInteger(templateVersion))throw new ProductError(422,"TEMPLATE_REQUIRED","Choose an active contract template.");
 const t=(await client.query("select t.template_id,t.status,t.active_version,v.name,v.body from app_private.contract_templates t join app_private.contract_template_versions v on v.template_id=t.template_id and v.version=t.active_version where t.template_id=$1 for share of t",[templateId])).rows[0];
 if(!t||t.status!=="Active")throw new ProductError(422,"TEMPLATE_NOT_ACTIVE","This template is not active. Choose another template.");
 if(Number(t.active_version)!==Number(templateVersion))throw new ProductError(409,"TEMPLATE_CHANGED","A newer template version was published. Reload before generating.");
 return {template_id:t.template_id as string,version:Number(t.active_version),name:t.name as string,body:t.body as string};
}
