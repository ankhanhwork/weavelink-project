import {test} from "node:test";
import assert from "node:assert/strict";
import {orderEmail} from "../packages/domain/orders/emails.ts";
import {sendMail} from "../packages/auth/src/mailer.ts";

const origin="https://storefront.example.invalid";
const company={phone:"+84900000009",address:"1 <Seller> Street, Ho Chi Minh City",email:null};
const order={order_id:"a891a766-f811-41c4-b2b0-14b5a00cc553",order_number:"SO-2026-0428",status:"DigitalDesignApproved",created_at:"2026-12-21T18:30:00Z",delivery_evidence_verified_at:"2026-12-22T03:00:00Z",
 contact_email:"buyer@example.com",product_name_snapshot:"Áo polo <b>",size_quantities:{M:40,L:80},buyer_type:"BusinessBuyer",buyer_legal_name:"A & B",buyer_tax_id:"0300000428",billing_address:"88 Đường số 3",signer_position:"Giám đốc",contact_phone:"0900000428",
 recipient_name:"<script>x</script>",phone:"0900000129",address_line:"12 Đường số 7",ward:"An Lạc",province:"TP. Hồ Chí Minh",merchandise_subtotal_vnd:"13440000",merge_discount_vnd:0,design_fee_vnd:0,sample_fee_vnd:0,shipping_vnd:30000,total_vnd:"13470000",
 contract_total_vnd:"13470000",accepted_deposit_vnd:"6735000",balance_due_vnd:"6735000",carrier:"Dony Delivery",tracking_number:"DNY-1",color:"Navy",material:"Cotton",print_method:null,image_id:null,in_batch:false};

test("the order email carries the saved order in Vietnam time and escapes stored text",()=>{
 const mail=orderEmail("placed",order,origin,company);
 assert.equal(mail.subject,"Dony – Đã nhận đơn SO-2026-0428");
 for(const text of ["22/12/2026","120 sản phẩm","13.470.000 ₫","Xanh navy",`${origin}/orders/${order.order_id}`,"Dony may mẫu","1 &#60;Seller&#62; Street, TP. Hồ Chí Minh &middot; 090 000 0009"])assert.ok(mail.html.includes(text),text);
 assert.ok(!mail.html.includes("<script>"));assert.ok(!mail.html.includes("polo <b>"));assert.ok(!/undefined|null|NaN/.test(mail.html));
 assert.ok(!mail.html.includes("Phí may mẫu"));
});

test("the next step follows the order: no sample, or a shared batch",()=>{
 const skipped=orderEmail("placed",{...order,status:"PendingContract"},origin,company).html;
 assert.ok(!skipped.includes("Dony may mẫu"));assert.ok(skipped.includes("Dony đang chuẩn bị hợp đồng"));
 assert.ok(orderEmail("placed",{...order,in_batch:true},origin,company).html.includes("Chờ chốt lô sản xuất chung"));
});

test("the delivery email asks for the balance only when one is due",()=>{
 assert.ok(orderEmail("delivered",order,origin,company).html.includes("Hạn thanh toán"));
 const paid=orderEmail("delivered",{...order,balance_due_vnd:"0"},origin,company).html;
 assert.ok(!paid.includes("Hạn thanh toán"));assert.ok(!paid.includes("7 ngày"));
});

test("nothing is sent without a mailbox or to a reserved demo address",async()=>{
 delete process.env.SMTP_USER;delete process.env.SMTP_PASSWORD;
 assert.equal(await sendMail({to:"someone@gmail.com",subject:"x",html:"x",text:"x"}),false);
 process.env.SMTP_USER="shop@example.invalid";process.env.SMTP_PASSWORD="synthetic";
 try{for(const to of ["demo.user07@example.invalid","buyer@example.com"])assert.equal(await sendMail({to,subject:"x",html:"x",text:"x"}),false);}
 finally{delete process.env.SMTP_USER;delete process.env.SMTP_PASSWORD;}
});
