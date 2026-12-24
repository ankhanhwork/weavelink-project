import "server-only";
import {after} from "next/server.js"; // the extension lets plain Node tests resolve it
import {withCatalogConnection,withOrdersConnection} from "../../auth/src/database.ts";
import {originFor} from "../../auth/src/http.ts";
import {viMessages} from "../../auth/src/vi-dictionary.ts";
import {displayAddress,displayPhone,fallbackContacts,readContacts,type Contacts} from "../company-contacts.ts";
import {mailConfigured,sendMail,type Mail} from "../../auth/src/mailer.ts";

export type OrderEmailKind="placed"|"delivered";
export type OrderEmailRow={
 order_id:string;order_number:string;status:string;created_at:Date|string;delivery_evidence_verified_at:Date|string|null;
 contact_email:string|null;product_name_snapshot:string;size_quantities:Record<string,number>;
 buyer_type:string;buyer_legal_name:string;buyer_tax_id:string|null;billing_address:string;signer_position:string|null;contact_phone:string|null;
 recipient_name:string;phone:string;address_line:string;ward:string;province:string;
 merchandise_subtotal_vnd:string|number;merge_discount_vnd:string|number|null;design_fee_vnd:string|number|null;sample_fee_vnd:string|number|null;shipping_vnd:string|number;total_vnd:string|number;
 contract_total_vnd:string|number|null;accepted_deposit_vnd:string|number|null;balance_due_vnd:string|number|null;
 carrier:string|null;tracking_number:string|null;color:string|null;material:string|null;print_method:string|null;image_id:string|null;in_batch:boolean;
};

const ABYSS="#030723",DONY="#0000FE",THREAD="#FFF110",MIST="#EEF0FA",PAPER="#FFFFFF",INK="#0B1030",MUTED="#4A4F6A",LINE="#E3E6F2",FAINT="#6B708C";
const FONT="'Be Vietnam Pro','Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";
const table=(attrs="")=>`<table role="presentation" cellpadding="0" cellspacing="0" border="0" ${attrs}>`;
const esc=(value:unknown)=>String(value??"").replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const money=(value:unknown)=>`${Number(value??0).toLocaleString("vi-VN")} ₫`;
const day=(value:Date|string)=>new Date(value).toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",day:"2-digit",month:"2-digit",year:"numeric"});

/** English caption: smaller and fainter than the Vietnamese it follows. */
const cap=(en:string,size=12,color=FAINT,inline=false)=>`<span lang="en" style="${inline?"":"display:block;margin-top:2px;"}font:400 ${size}px/${Math.round(size*1.45)}px ${FONT};letter-spacing:0;color:${color};">${en}</span>`;
const seam=(color:string)=>`<div style="border-top:2px dashed ${color};height:0;line-height:0;font-size:0;">&nbsp;</div>`;

type Pair=[vi:string,en:string];
type Row=[vi:string,en:string,value:string];

function hero(origin:string,p:{photo:string;alt:string;badge:Pair;title:Pair;lead:Pair;cta:Pair;href:string;stats:Row[]}){
 const cells=p.stats.map(([vi,en,value])=>`<td class="stat" width="${Math.floor(100/p.stats.length)}%" style="vertical-align:top;padding:0 8px 0 0;"><div style="font:800 16px/22px ${FONT};color:${PAPER};white-space:nowrap;">${value}</div><div style="font:400 12px/17px ${FONT};color:#FFFFFFA6;">${vi}${cap(en,11,"#FFFFFF80")}</div></td>`).join("");
 return `<tr><td style="background:${ABYSS};border-radius:24px 24px 0 0;">${table('width="100%"')}
<tr><td class="pad" style="padding:22px 32px 18px;">${table('width="100%"')}<tr>
<td width="46" style="vertical-align:middle;"><img src="${origin}/email/dony-mark.png" width="42" height="42" alt="Dony" style="display:block;border-radius:50%;"></td>
<td style="vertical-align:middle;padding-left:10px;font:800 18px/20px ${FONT};color:${PAPER};letter-spacing:1px;">DONY<br><span style="font:600 9px/14px ${FONT};letter-spacing:1.6px;color:#FFFFFFA6;">GARMENT MANUFACTURING</span></td>
<td align="right" style="vertical-align:middle;"><a href="${origin}" style="font:700 13px/18px ${FONT};color:${THREAD};text-decoration:none;">WeaveLink</a></td></tr></table></td></tr>
<tr><td><img src="${origin}/email/${p.photo}" width="600" alt="${p.alt}" style="display:block;width:100%;max-width:600px;height:auto;"></td></tr>
<tr><td class="pad" style="padding:26px 32px 28px;">
${table()}<tr><td style="background:${THREAD};border-radius:30px;padding:6px 14px;font:800 12px/16px ${FONT};color:${INK};">${p.badge[0]} ${cap(`&middot; ${p.badge[1]}`,11,"#4F5210",true)}</td></tr></table>
<h1 class="h1" style="margin:16px 0 10px;font:800 29px/36px ${FONT};color:${PAPER};letter-spacing:-.5px;">${p.title[0]}${cap(p.title[1],15,"#FFFFFF99")}</h1>
<p style="margin:0;font:400 16px/25px ${FONT};color:#FFFFFFD9;">${p.lead[0]}${cap(p.lead[1],13,"#FFFFFF99")}</p>
${table('class="btn" style="margin-top:24px;"')}<tr><td style="background:${THREAD};border-radius:999px;text-align:center;"><a href="${p.href}" style="display:inline-block;padding:15px 30px;font:800 15px/20px ${FONT};color:${INK};text-decoration:none;border-radius:999px;">${p.cta[0]} &rarr;${cap(p.cta[1],12,"#4F5210")}</a></td></tr></table>
</td></tr>
<tr><td class="pad" style="padding:0 32px;">${seam("#FFFFFF2E")}</td></tr>
<tr><td class="pad" style="padding:20px 32px 8px;">${table('width="100%"')}<tr>${cells}</tr></table></td></tr>
</table></td></tr>`;
}

const card=(title:Pair,inner:string)=>`<tr><td class="pad" style="background:${PAPER};padding:26px 32px;"><h2 style="margin:0 0 16px;font:800 19px/25px ${FONT};color:${INK};">${title[0]}${cap(title[1])}</h2>${inner}</td></tr>
<tr><td style="background:${PAPER};padding:0 32px;">${seam(LINE)}</td></tr>`;

function rows(items:Row[],total?:Row){
 const body=items.map(([vi,en,value],i)=>{const top=i?`border-top:1px solid ${LINE};`:"";return `<tr><td style="${top}padding:9px 0;font:400 14px/21px ${FONT};color:${MUTED};">${vi}${cap(en)}</td><td align="right" style="${top}padding:9px 0 9px 12px;font:600 14px/21px ${FONT};color:${INK};">${value}</td></tr>`;}).join("");
 const sum=total?`<tr><td style="border-top:2px solid ${INK};padding:12px 0 0;font:800 15px/22px ${FONT};color:${INK};">${total[0]}${cap(total[1])}</td><td align="right" style="border-top:2px solid ${INK};padding:12px 0 0;font:800 20px/24px ${FONT};color:${DONY};white-space:nowrap;">${total[2]}</td></tr>`:"";
 return `${table('width="100%"')}${body}${sum}</table>`;
}

function product(origin:string,o:OrderEmailRow,quantity:number,size:number){
 const meta=[o.color,o.material,o.print_method].filter(Boolean).map(x=>esc(viMessages[x!]??x)).join(" &middot; ");
 const chips=Object.entries(o.size_quantities).map(([label,count])=>`<span style="display:inline-block;margin:0 6px 6px 0;background:${MIST};border-radius:8px;padding:3px 8px;font:600 12px/18px ${FONT};color:${INK};white-space:nowrap;">${esc(label)} <b style="color:${DONY};">${Number(count)}</b></span>`).join("");
 const photo=o.image_id?`<td width="${size+16}" style="vertical-align:top;"><img src="${origin}/api/catalog/images/${o.image_id}" width="${size}" alt="" style="display:block;width:${size}px;height:auto;border-radius:16px;"></td>`:"";
 return `${table('width="100%" style="margin-bottom:18px;"')}<tr>${photo}<td style="vertical-align:top;">
<p style="margin:0 0 3px;font:800 16px/22px ${FONT};color:${INK};">${esc(o.product_name_snapshot)}</p>
<p style="margin:0 0 10px;font:400 13px/19px ${FONT};color:${MUTED};">${meta}</p>${chips}
<p style="margin:2px 0 0;font:800 13px/18px ${FONT};color:${INK};">Tổng ${quantity} sản phẩm${cap(`Total ${quantity} pcs`,11)}</p></td></tr></table>`;
}

const block=(title:Pair,lines:string[])=>`<p style="margin:0 0 8px;font:700 12px/16px ${FONT};color:${DONY};">${title[0]}${cap(title[1],11)}</p><p style="margin:0;font:400 14px/22px ${FONT};color:${INK};">${lines.join("<br>")}</p>`;

const steps=(items:Pair[])=>`${table('width="100%"')}${items.map(([vi,en],i)=>`<tr><td width="30" style="vertical-align:top;"><div style="width:28px;height:28px;border-radius:14px;background:${i?MIST:THREAD};color:${i?MUTED:INK};font:800 13px/28px ${FONT};text-align:center;">${i+1}</div><div style="margin-left:13px;height:25px;${i<items.length-1?`border-left:2px dashed ${LINE};`:""}"></div></td>
<td style="vertical-align:top;padding:4px 0 10px 10px;font:${i?400:800} 14px/20px ${FONT};color:${INK};">${vi}${cap(en)}</td></tr>`).join("")}</table>`;

const closing=(origin:string,company:Contacts,sign:Pair,reason:Pair)=>`<tr><td class="pad" style="background:${PAPER};border-radius:0 0 24px 24px;padding:26px 32px;">${table()}<tr>
<td style="vertical-align:top;padding-right:14px;"><img src="${origin}/email/dony-mark.png" width="44" height="44" alt="" style="display:block;border-radius:50%;"></td>
<td style="vertical-align:top;"><p style="margin:0 0 6px;font:400 14px/22px ${FONT};color:${INK};">${sign[0]}${cap(sign[1])}</p><p style="margin:0;font:800 14px/20px ${FONT};color:${INK};">Đội đồng phục Dony${cap("The Dony uniform team")}</p></td></tr></table></td></tr>
<tr><td style="padding:24px 20px 8px;text-align:center;font:400 12px/19px ${FONT};color:${MUTED};">
<p style="margin:0 0 8px;font:800 13px/18px ${FONT};color:${INK};">Một đường chỉ. Mọi bộ đồng phục.${cap("One thread. Every uniform.",11)}</p>
<p style="margin:0 0 8px;">DONY Garment Manufacturing Co., Ltd. &middot; ${esc(displayAddress(company.address??"","vi"))} &middot; ${esc(displayPhone(company.phone??""))}</p>
<p style="margin:0 0 8px;">${reason[0]}${cap(reason[1],11)}</p>
<p style="margin:0;"><a href="${origin}/orders" style="color:${DONY};font-weight:700;text-decoration:none;">Đơn hàng của tôi ${cap("My orders",11,FAINT,true)}</a> &nbsp;&middot;&nbsp; <a href="${origin}/contact" style="color:${DONY};font-weight:700;text-decoration:none;">Liên hệ ${cap("Contact",11,FAINT,true)}</a></p></td></tr>`;

const page=(title:string,preheader:string,body:string)=>`<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="x-apple-disable-message-reformatting"><meta name="color-scheme" content="light"><title>${title}</title>
<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>
body{margin:0;padding:0;background:${MIST};}
img{border:0;outline:none;text-decoration:none;}
@media (max-width:620px){
.wrap{padding:8px 0 !important;}
.pad{padding-left:20px !important;padding-right:20px !important;}
.h1{font-size:25px !important;line-height:31px !important;}
.col{display:block !important;width:100% !important;padding:0 0 14px !important;}
.stat{display:inline-block !important;width:50% !important;padding:0 0 16px !important;box-sizing:border-box;}
.btn,.btn td{width:100% !important;}
.btn a{display:block !important;}
}
</style></head>
<body style="margin:0;padding:0;background:${MIST};"><div style="display:none;max-height:0;overflow:hidden;opacity:0;">${preheader}</div>
${table(`width="100%" style="background:${MIST};"`)}<tr><td class="wrap" align="center" style="padding:24px 12px;">
${table(`width="100%" style="max-width:600px;font-family:${FONT};color:${INK};"`)}
${body}
</table></td></tr></table></body></html>`;

/** Pure: one saved order in, one bilingual email out. Every stored value is escaped. */
export function orderEmail(kind:OrderEmailKind,o:OrderEmailRow,origin:string,company:Contacts):Omit<Mail,"to">{
 const number=esc(o.order_number),href=`${origin}/orders/${o.order_id}`,quantity=Object.values(o.size_quantities).reduce((n,x)=>n+Number(x),0);
 const address=[o.address_line,o.ward,o.province].map(esc).join(", ");
 if(kind==="placed"){
  const skipped=o.status==="PendingContract";
  const lead:Pair=o.in_batch?["Đơn hàng đã được đăng ký vào lô sản xuất chung. Dony sẽ báo anh/chị khi lô được chốt.","Your order is registered in a shared production batch. Dony will let you know when the batch is confirmed."]
   :skipped?["Dony đang chuẩn bị hợp đồng. Anh/chị sẽ được báo khi hợp đồng sẵn sàng để ký.","Dony is preparing your contract. We will let you know when it is ready to sign."]
   :["Bước tiếp theo, Dony sẽ may một mẫu thật để anh/chị kiểm tra trước khi ký hợp đồng.","Next, Dony makes a physical sample for you to check before you sign the contract."];
  const next:Pair[]=[...(skipped?[]:[["Dony may mẫu, anh/chị duyệt mẫu","Dony makes a sample and you approve it"] as Pair]),...(o.in_batch?[["Chờ chốt lô sản xuất chung","Wait for the shared batch to be confirmed"] as Pair]:[]),
   ["Ký hợp đồng và đặt cọc 50%","Sign the contract and pay the 50% deposit"],["Sản xuất và giao hàng","Production and delivery"]];
  const price:Row[]=[["Tiền hàng","Merchandise",money(o.merchandise_subtotal_vnd)]];
  if(Number(o.merge_discount_vnd))price.push(["Giảm giá sản xuất linh hoạt","Flexible production discount",`&minus;${money(o.merge_discount_vnd)}`]);
  if(Number(o.design_fee_vnd))price.push(["Phí thiết kế","Design fee",money(o.design_fee_vnd)]);
  if(Number(o.sample_fee_vnd))price.push(["Phí may mẫu","Sample fee",money(o.sample_fee_vnd)]);
  price.push(["Phí vận chuyển","Shipping",money(o.shipping_vnd)]);
  const buyer=[`<b>${esc(o.buyer_legal_name)}</b>`,o.buyer_tax_id&&`MST ${esc(o.buyer_tax_id)}`,esc(o.signer_position),esc(o.billing_address),[o.contact_phone,o.contact_email].filter(Boolean).map(esc).join(" &middot; ")].filter(Boolean) as string[];
  const subject=`Dony – Đã nhận đơn ${o.order_number}`;
  return {subject,text:`Dony đã nhận đơn ${o.order_number}. ${lead[0]}\nTổng cộng: ${money(o.total_vnd)}\nXem đơn hàng: ${href}\n\nDony has received order ${o.order_number}. ${lead[1]}`,html:page(esc(subject),lead[0],
   hero(origin,{photo:"hero-order.jpg",alt:"Áo polo, logo thêu và đồng phục Dony",badge:["Đã nhận đơn hàng","Order received"],title:["Cảm ơn anh/chị đã đặt may cùng Dony","Thank you for your order"],lead,cta:["Xem đơn hàng","View order"],href,
    stats:[["Mã đơn","Order",number],["Ngày đặt","Placed",day(o.created_at)],["Số lượng","Quantity",`${quantity} sản phẩm`],["Tổng tiền","Total",money(o.total_vnd)]]})
   +card(["Chi tiết đơn hàng","Order details"],product(origin,o,quantity,108)+rows(price,["Tổng cộng","Total",money(o.total_vnd)]))
   +card(["Thông tin đơn hàng","Order information"],`${table('width="100%"')}<tr><td class="col" width="55%" style="vertical-align:top;padding-right:16px;">${block(["Bên mua (in trên hợp đồng)","Buyer (on the contract)"],buyer)}</td><td class="col" width="45%" style="vertical-align:top;">${block(["Giao đến","Deliver to"],[`<b>${esc(o.recipient_name)}</b> &middot; ${esc(o.phone)}`,address])}</td></tr></table>`)
   +card(["Các bước tiếp theo","What happens next"],steps(next))
   +closing(origin,company,["Cần đổi thông tin trước khi ký hợp đồng? Anh/chị chỉ cần trả lời email này.","Need to change something before the contract is signed? Just reply to this email."],["Anh/chị nhận email này vì đã đặt hàng trên cửa hàng Dony.","You're receiving this because you placed an order at the Dony store."]))};
 }
 const balance=Number(o.balance_due_vnd??0),subject=`Dony – Đơn ${o.order_number} đã giao thành công`;
 // The balance clock starts at receipt: confirmed by the Customer, or recorded automatically 3 days after verified delivery.
 const lead:Pair=balance>0?["Anh/chị kiểm tra hàng rồi xác nhận đã nhận trên trang đơn hàng. Phần còn lại thanh toán trong 7 ngày kể từ khi xác nhận.","Check your items, then confirm receipt on the order page. The balance is due within 7 days of confirming."]
  :["Anh/chị kiểm tra hàng rồi xác nhận đã nhận trên trang đơn hàng để hoàn tất.","Check your items, then confirm receipt on the order page to complete the order."];
 const stats:Row[]=[["Mã đơn","Order",number],["Đã giao","Delivered",day(o.delivery_evidence_verified_at??new Date())]];
 if(balance>0)stats.push(["Còn lại","Balance",money(balance)],["Hạn thanh toán, từ khi nhận","Due, after receipt","7 ngày"]);
 return {subject,text:`Đơn ${o.order_number} đã giao thành công. ${lead[0]}\n${balance>0?`Còn lại: ${money(balance)}\n`:""}Xem đơn hàng: ${href}\n\nOrder ${o.order_number} has been delivered. ${lead[1]}`,html:page(esc(subject),lead[0],
  hero(origin,{photo:"hero-delivery.jpg",alt:"Áo được kiểm, gấp và đóng gói tại xưởng Dony",badge:["Giao hàng thành công","Delivered"],title:["Đơn hàng đã đến tay anh/chị","Your order has arrived"],lead,cta:["Xác nhận đã nhận hàng","Confirm receipt"],href,stats})
  +card(["Giao hàng","Delivery"],product(origin,o,quantity,72)+rows([["Đơn vị vận chuyển","Carrier",esc(o.carrier)],["Mã vận đơn","Tracking number",esc(o.tracking_number)],["Người nhận","Recipient",`${esc(o.recipient_name)} &middot; ${esc(o.phone)}`],["Địa chỉ","Address",address]]))
  +card(["Thanh toán","Payment"],rows([["Giá trị hợp đồng","Contract total",money(o.contract_total_vnd??o.total_vnd)],["Đã đặt cọc","Deposit paid",`&minus;${money(o.accepted_deposit_vnd)}`]],["Còn lại","Balance",money(balance)])
   +(balance>0?`<p style="margin:14px 0 0;font:400 13px/20px ${FONT};color:${MUTED};">Nếu anh/chị chưa xác nhận, hệ thống tự ghi nhận đã nhận hàng sau 3 ngày.${cap("If you do not confirm, receipt is recorded automatically after 3 days.")}</p>`:""))
  +closing(origin,company,["Hàng chưa đúng số lượng hoặc có lỗi? Anh/chị trả lời email này kèm ảnh, Dony sẽ liên hệ lại.","Wrong quantity or a defect? Reply to this email with photos and Dony will get back to you."],["Anh/chị nhận email này vì có đơn hàng tại Dony.","You're receiving this because you have an order with Dony."]))};
}

export async function readOrderEmail(orderId:string,actor:string,role:string):Promise<OrderEmailRow|undefined>{
 const order=await withOrdersConnection(async client=>{
  await client.query("select set_config('app.order_actor',$1,true),set_config('app.order_role',$2,true)",[actor,role]);
  return (await client.query(`select o.*,s.spec->>'color' as color,s.spec->>'material' as material,s.spec->>'print_method' as print_method,
   exists(select 1 from app_private.batch_registrations r where r.order_id=o.order_id) as in_batch,
   (select d.product_id from app_private.designs d where d.design_id=o.design_id) as product_id
   from app_private.orders o cross join lateral (select app_private.design_version_spec(o.design_version_id) as spec) s where o.order_id=$1`,[orderId])).rows[0];
 });
 if(!order)return undefined;
 // Only the catalog role may read product photos; without one the email simply has no picture.
 const image=await withCatalogConnection(async client=>(await client.query(`select vi.asset_id from app_private.product_variant_images vi
  where vi.product_id=$1 order by vi.side<>'Front',vi.color_name<>coalesce($2::text,'White'),vi.color_name limit 1`,[order.product_id,order.color])).rows[0]).catch(()=>undefined);
 return {...order,image_id:image?.asset_id??null};
}

/** Runs after the response, so after the commit: a mail problem never blocks or undoes the order. */
export function queueOrderEmail(kind:OrderEmailKind,orderId:string,actor:string,role:string){
 if(!mailConfigured())return;
 // shortcut: one attempt and no retry; the in-app notice stays authoritative. Move to an outbox worker if lost emails matter.
 after(async()=>{try{
  const order=await readOrderEmail(orderId,actor,role);
  if(!order?.contact_email)return;
  const company=await withCatalogConnection(readContacts).catch(()=>fallbackContacts);
  await sendMail({to:order.contact_email,...orderEmail(kind,order,originFor("Customer"),company)});
 }catch(e){console.error(JSON.stringify({event:"order_email_failed",kind,order_id:orderId,reason:(e as {code?:string}).code??(e as Error).name}));}});
}
