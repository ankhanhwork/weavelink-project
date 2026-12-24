import "server-only";
import type {PoolClient} from "pg";
import {ProductError,uuid} from "./product-input.ts";
import type {TemplatePlaceholder} from "../../../../packages/domain/orders/contract-template.ts";
import {depositDueVnd,BALANCE_DUE_DAYS,RECEIPT_AUTO_CONFIRM_DAYS} from "../../../../packages/domain/orders/model.ts";
import {displayAddress,displayPhone,readContacts} from "../../../../packages/domain/company-contacts.ts";
import {buyerTypeLabel,formatVnd,type ContractLanguage,type ContractSnapshot} from "./contract-pdf.ts";

/** Party B details from the S49 contacts. Only the catalog role may read them, so this borrows it inside the open orders transaction (nesting a second connection can exhaust the pool). */
export async function contractSeller(client:PoolClient,lang:ContractLanguage):Promise<ContractSnapshot["seller"]>{
 await client.query("set local role weavelink_catalog");const {address,phone}=await readContacts(client);await client.query("set local role weavelink_orders");
 return {address:displayAddress(address??"",lang),phone:displayPhone(phone??"")};
}
export const contractLanguage=(v:unknown):ContractLanguage=>v==="en"?"en":"vi";
const DEPOSIT_PERCENT=50;

// MFG-09 BR-003: placeholder values come only from the stored order snapshot, its approved sample and the account name.
// Pure, so live orders and the fixed preview sample go through the same wording in both languages.
export function placeholderValues(o:Record<string,any>,sample:{sample_id:string;cycle:number}|null,customerName:string,sourceRequestId:string,lang:ContractLanguage):Partial<Record<TemplatePlaceholder,string>>{
 const vnd=(n:unknown)=>formatVnd(Number(n??0),lang),total=Number(o.contract_total_vnd??o.total_vnd),percent=Number(o.deposit_percent??DEPOSIT_PERCENT),deposit=depositDueVnd(total,percent);
 const balanceRule=lang==="en"
  ?`${vnd(total-deposit)}, due ${BALANCE_DUE_DAYS} calendar days after Party A confirms receipt, or after the system confirms receipt automatically ${RECEIPT_AUTO_CONFIRM_DAYS} days after Party B verifies delivery`
  :`${vnd(total-deposit)}, đến hạn ${BALANCE_DUE_DAYS} ngày lịch sau khi Bên A xác nhận đã nhận hàng hoặc hệ thống tự xác nhận ${RECEIPT_AUTO_CONFIRM_DAYS} ngày sau khi Bên B xác minh giao hàng`;
 return {"order.id":o.order_number,"order.total_vnd":vnd(total),"order.merchandise_vnd":vnd(o.merchandise_subtotal_vnd),"order.shipping_vnd":vnd(o.shipping_vnd),"order.tax_vnd":vnd(o.tax_vnd),
  "order.discount_vnd":vnd(o.merge_discount_vnd),"order.design_fee_vnd":vnd(o.design_fee_vnd),"order.deposit_percent":`${percent}%`,"order.deposit_due_vnd":vnd(deposit),
  "order.balance_due_rule":balanceRule,
  "order.approved_sample_id":sample?`${sample.sample_id} (${lang==="en"?"cycle":"chu kỳ"} ${sample.cycle})`:"",
  "order.design_version_id":o.design_version_id,"order.source_design_request_id":sourceRequestId,
  "customer.full_name":customerName,"buyer.legal_name":o.buyer_legal_name,"buyer.tax_id":o.buyer_tax_id,"buyer.type":buyerTypeLabel(o.buyer_type,lang),
  "product.name":`${o.product_name_snapshot} · ${o.sku_snapshot}`,"shipping_address":[o.address_line,o.ward,o.province,o.country].filter(Boolean).join(", ")};
}

export async function templateValues(client:PoolClient,o:Record<string,any>,sample:{sample_id:string;cycle:number}|null,lang:ContractLanguage="vi"){
 const customer=await client.query("select full_name from app_private.users where user_id=$1",[o.customer_id]);
 const request=await client.query("select app_private.order_source_design_request($1) id",[o.order_id]);
 return placeholderValues(o,sample,customer.rows[0]?.full_name??"",request.rows[0]?.id??"",lang);
}

/** FR-001/FR-003: the chosen template must be Active and the caller must have reviewed its current published version. */
export async function activeTemplateVersion(client:PoolClient,templateId:unknown,templateVersion:unknown){
 if(typeof templateId!=="string"||!uuid.test(templateId)||!Number.isSafeInteger(templateVersion))throw new ProductError(422,"TEMPLATE_REQUIRED","Choose an active contract template.");
 const t=(await client.query("select t.template_id,t.status,t.active_version,t.language,v.name,v.body from app_private.contract_templates t join app_private.contract_template_versions v on v.template_id=t.template_id and v.version=t.active_version where t.template_id=$1 for share of t",[templateId])).rows[0];
 if(!t||t.status!=="Active")throw new ProductError(422,"TEMPLATE_NOT_ACTIVE","This template is not active. Choose another template.");
 if(Number(t.active_version)!==Number(templateVersion))throw new ProductError(409,"TEMPLATE_CHANGED","A newer template version was published. Reload before generating.");
 return {template_id:t.template_id as string,version:Number(t.active_version),name:t.name as string,body:t.body as string,language:contractLanguage(t.language)};
}

/** The single mapping from an order row to the PDF snapshot, shared by contract generation and the template PDF preview. */
export function orderContractSnapshot(o:Record<string,any>,sample:{cycle:unknown}|null|undefined,total:number,deposit:number,templateTerms:ContractSnapshot["templateTerms"],extra:Pick<ContractSnapshot,"seller"|"contractVersion"|"representative"|"citizenId"|"preview">&{language:ContractLanguage}):ContractSnapshot{
 return {orderNumber:o.order_number,buyerName:o.buyer_legal_name,buyerType:o.buyer_type,taxId:o.buyer_tax_id,billingAddress:o.billing_address,recipient:o.recipient_name,phone:o.phone,contactPhone:o.contact_phone??undefined,email:o.contact_email??undefined,signerPosition:o.signer_position??undefined,deliveryAddress:[o.address_line,o.ward,o.province,o.country].filter(Boolean).join(", "),product:o.product_name_snapshot,sku:o.sku_snapshot,designVersion:o.design_version_id,sampleCycle:Number(sample?.cycle??o.current_sample_cycle),quantities:o.size_quantities,merchandiseVnd:Number(o.merchandise_subtotal_vnd),designFeeVnd:Number(o.design_fee_vnd),sampleFeeVnd:Number(o.sample_fee_vnd??0),shippingVnd:Number(o.shipping_vnd),discountVnd:Number(o.merge_discount_vnd),taxVnd:Number(o.tax_vnd),totalVnd:total,depositPercent:deposit,productionTerms:o.merge_opt_in?{kind:"Flexible",policyVersion:String(o.merge_policy_version)}:{kind:"Standard"},templateTerms,generatedAt:new Date().toISOString(),...extra};
}

// Fixed, clearly synthetic order used by the template editor so previews do not depend on real orders (or on Sales having any).
// It is written in the template's language so an English preview reads as an English contract.
const SAMPLE_TEXT={vi:{buyer:"Công ty TNHH Đồng phục Mẫu",billing:"1 Đường Mẫu, Phường Mẫu, TP. Hồ Chí Minh",recipient:"Nguyễn Văn Mẫu",position:"Trưởng phòng Hành chính",street:"1 Đường Mẫu",ward:"Phường Mẫu",city:"TP. Hồ Chí Minh",product:"Áo polo đồng phục"},
 en:{buyer:"Sample Uniform Co., Ltd.",billing:"1 Sample Street, Sample Ward, Ho Chi Minh City",recipient:"Alex Nguyen",position:"Office manager",street:"1 Sample Street",ward:"Sample Ward",city:"Ho Chi Minh City",product:"Corporate polo shirt"}} as const;
export const samplePreviewOrder=(lang:ContractLanguage):Record<string,any>=>{const t=SAMPLE_TEXT[lang];return {order_number:"SO-MAU-0001",buyer_legal_name:t.buyer,buyer_type:"BusinessBuyer",buyer_tax_id:"0000000000",billing_address:t.billing,
 recipient_name:t.recipient,phone:"0900000000",contact_phone:"0900000000",contact_email:"lien.he@example.com",signer_position:t.position,address_line:t.street,ward:t.ward,province:t.city,country:"VN",product_name_snapshot:t.product,sku_snapshot:"WL-POLO-MAU",
 design_version_id:"DV-MAU-0001",current_sample_cycle:1,size_quantities:{S:20,M:40,L:30,XL:10},merchandise_subtotal_vnd:10900000,design_fee_vnd:0,sample_fee_vnd:0,shipping_vnd:30000,merge_discount_vnd:0,tax_vnd:0,total_vnd:10930000,merge_opt_in:false};};
export const SAMPLE_PREVIEW_SAMPLE={sample_id:"SAMPLE-MAU-0001",cycle:1};
export const samplePreviewValues=(lang:ContractLanguage)=>placeholderValues(samplePreviewOrder(lang),SAMPLE_PREVIEW_SAMPLE,SAMPLE_TEXT[lang].recipient,"DR-MAU-0001",lang);
