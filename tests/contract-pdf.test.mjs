import test from "node:test";
import assert from "node:assert/strict";
import {PDFDocument} from "pdf-lib";
import {renderContractPdf} from "../apps/staff/src/lib/contract-pdf.ts";
import {orderContractSnapshot} from "../apps/staff/src/lib/contract-terms.ts";
import {vndInWords} from "../apps/staff/src/lib/money-words.ts";

const seller={address:"1 Seller Street",phone:"0900000009"};
test("MFG-09 fixed contract PDF embeds readable Vietnamese and authoritative demo totals",async()=>{
 const bytes=await renderContractPdf({seller,orderNumber:"SO-2026-0001",buyerName:"Đại học Ánh Dương",buyerType:"BusinessBuyer",taxId:"DEMO-01",billingAddress:"12 Nguyễn Huệ, Quận 1",recipient:"Trần Hải Yến",phone:"0900000000",deliveryAddress:"12 Nguyễn Huệ, Quận 1, TP Hồ Chí Minh",product:"Áo thun cổ tròn",sku:"TS-001",designVersion:"design-v1",sampleCycle:1,quantities:{M:10,L:10},merchandiseVnd:1500000,designFeeVnd:0,shippingVnd:30000,discountVnd:0,taxVnd:0,totalVnd:1530000,depositPercent:50,generatedAt:"2026-11-07 10:00"});
 assert.equal(bytes.subarray(0,5).toString(),"%PDF-");const pdf=await PDFDocument.load(bytes);assert.ok(pdf.getPageCount()<=2);assert.ok(bytes.length>5000);
 await assert.rejects(renderContractPdf({seller,orderNumber:"",buyerName:"x",buyerType:"BusinessBuyer",taxId:"",billingAddress:"",recipient:"x",phone:"",deliveryAddress:"",product:"",sku:"",designVersion:"",sampleCycle:1,quantities:{},merchandiseVnd:10,designFeeVnd:0,shippingVnd:0,discountVnd:0,taxVnd:0,totalVnd:11,depositPercent:50,generatedAt:"now"}),RangeError);
});
test("MFG-09 renders a flexible-terms contract whose total subtracts the snapshotted incentive",async()=>{
 const bytes=await renderContractPdf({seller,orderNumber:"SO-2026-0099",buyerName:"Buyer",buyerType:"BusinessBuyer",taxId:"T",billingAddress:"A",recipient:"R",phone:"0900000000",deliveryAddress:"D",product:"Polo",sku:"P-1",designVersion:"v1",sampleCycle:1,quantities:{S:100},merchandiseVnd:2800000,designFeeVnd:0,shippingVnd:30000,discountVnd:140000,taxVnd:0,totalVnd:2690000,depositPercent:50,productionTerms:{kind:"Flexible",policyVersion:"MFG10-v4-demo"},generatedAt:"2026-11-10 10:00"});
 assert.ok(bytes.length>1000);
 await assert.rejects(renderContractPdf({seller,orderNumber:"SO-2026-0099",buyerName:"Buyer",buyerType:"BusinessBuyer",taxId:"T",billingAddress:"A",recipient:"R",phone:"0",deliveryAddress:"D",product:"Polo",sku:"P-1",designVersion:"v1",sampleCycle:1,quantities:{S:100},merchandiseVnd:2800000,designFeeVnd:0,shippingVnd:30000,discountVnd:140000,taxVnd:0,totalVnd:2830000,depositPercent:50,generatedAt:"now"}),RangeError);
});
test("MFG-06 BR-008 renders a design-service contract with its fee inside the total",async()=>{
 const base={seller,orderNumber:"SO-2026-0100",buyerName:"Buyer",buyerType:"BusinessBuyer",taxId:"T",billingAddress:"A",recipient:"R",phone:"0900000000",deliveryAddress:"D",product:"Polo",sku:"P-1",designVersion:"v1",sampleCycle:1,quantities:{S:10},merchandiseVnd:1750000,designFeeVnd:300000,shippingVnd:30000,discountVnd:0,taxVnd:0,depositPercent:50,generatedAt:"2026-11-11 10:00"};
 assert.ok((await renderContractPdf({...base,totalVnd:2080000})).length>1000);
 await assert.rejects(renderContractPdf({...base,totalVnd:1780000}),RangeError);
});

test("MFG-09 FR-006 renders template clauses, wrapping long text onto a new page when needed",async()=>{
 const base={seller,orderNumber:"SO-2026-0100",buyerName:"Buyer",buyerType:"BusinessBuyer",taxId:"T",billingAddress:"A",recipient:"R",phone:"0900000000",deliveryAddress:"D",product:"Polo",sku:"P-1",designVersion:"v1",sampleCycle:1,quantities:{S:10},merchandiseVnd:1000000,designFeeVnd:0,shippingVnd:30000,discountVnd:0,taxVnd:0,totalVnd:1030000,depositPercent:50,generatedAt:"2026-11-11 10:00"};
 const short=await renderContractPdf({...base,templateTerms:{name:"Mẫu chuẩn",version:2,text:"Điều 1. Đơn SO-2026-0100.\n\nĐiều 2. Tạm ứng 515.000 VND."}});
 const shortPages=(await PDFDocument.load(short)).getPageCount();assert.ok(shortPages<=3);
 const long=await renderContractPdf({...base,templateTerms:{name:"Mẫu dài",version:1,text:Array.from({length:40},(_,i)=>`Điều ${i+1}. ${"Nội dung điều khoản rất dài cần xuống dòng tự động. ".repeat(3)}`).join("\n")}});
 assert.ok((await PDFDocument.load(long)).getPageCount()>shortPages);
});

test("Owner 2026-12-17: the whole PDF follows the template language",async()=>{
 const {placeholderValues}=await import("../apps/staff/src/lib/contract-terms.ts");
 const base={seller,orderNumber:"SO-2026-0101",buyerName:"Buyer",buyerType:"Individual",taxId:"",billingAddress:"A",recipient:"R",phone:"0900000000",deliveryAddress:"D",product:"Polo",sku:"P-1",designVersion:"v1",sampleCycle:1,quantities:{S:10},merchandiseVnd:1000000,designFeeVnd:0,shippingVnd:30000,discountVnd:0,taxVnd:0,totalVnd:1030000,depositPercent:50,generatedAt:"2026-12-17T03:00:00Z"};
 const terms={name:"Mẫu",version:1,text:"ĐIỀU 1. CÁC BÊN\nNội dung ngắn."};
 const vi=await renderContractPdf({...base,templateTerms:terms}),en=await renderContractPdf({...base,language:"en",preview:true,templateTerms:{...terms,text:"ARTICLE 1. PARTIES\nShort text."}});
 assert.notEqual(Buffer.compare(vi,en),0);
 const o={order_number:"SO-1",total_vnd:1030000,merchandise_subtotal_vnd:1000000,shipping_vnd:30000,tax_vnd:0,merge_discount_vnd:0,design_fee_vnd:0,buyer_type:"Individual",buyer_legal_name:"B",buyer_tax_id:"",product_name_snapshot:"Polo",sku_snapshot:"P-1",address_line:"1 A",ward:"",province:"HCM",country:"VN",design_version_id:"v1"};
 const v=placeholderValues(o,{sample_id:"S1",cycle:2},"Name","",'vi'),e=placeholderValues(o,{sample_id:"S1",cycle:2},"Name","",'en');
 assert.equal(v["order.total_vnd"],"1.030.000 VND");assert.equal(e["order.total_vnd"],"1,030,000 VND");
 assert.equal(v["buyer.type"],"Cá nhân (B2C)");assert.equal(e["buyer.type"],"Individual (B2C)");
 assert.equal(e["order.approved_sample_id"],"S1 (cycle 2)");assert.match(e["order.balance_due_rule"],/^515,000 VND, due 7 calendar days/);
 assert.equal(v["shipping_address"],"1 A, HCM, VN");
});

test("Owner 2026-12-18: the contract total is written in words",()=>{
 for(const [n,vi,en] of [
  [0,"Không đồng","Zero Vietnamese dong"],
  [10930000,"Mười triệu chín trăm ba mươi nghìn đồng","Ten million nine hundred thirty thousand Vietnamese dong"],
  [1005021,"Một triệu không trăm linh năm nghìn không trăm hai mươi mốt đồng","One million five thousand twenty-one Vietnamese dong"],
  [2000000015,"Hai tỷ không trăm mười lăm đồng","Two billion fifteen Vietnamese dong"],
  [44054000,"Bốn mươi tư triệu không trăm năm mươi tư nghìn đồng","Forty-four million fifty-four thousand Vietnamese dong"]]){assert.equal(vndInWords(n,"vi"),vi);assert.equal(vndInWords(n,"en"),en);}
 assert.throws(()=>vndInWords(-1,"vi"),RangeError);
});
test("Owner 2026-12-18: Party A shows its own contact, signer position and citizen ID, not the recipient's phone",()=>{
 const base={order_id:"x",order_number:"SO-2026-0101",buyer_legal_name:"Công ty Mẫu",buyer_type:"BusinessBuyer",buyer_tax_id:"0000000000",billing_address:"A",recipient_name:"R",phone:"0900000001",contact_phone:"0900000002",contact_email:"buyer@example.com",signer_position:"Giám đốc",address_line:"A",ward:"W",province:"P",size_quantities:{S:10}};
 const snapshot=orderContractSnapshot(base,null,1,50,undefined,{language:"vi",citizenId:"000000000000"});
 assert.deepEqual([snapshot.contactPhone,snapshot.phone,snapshot.email,snapshot.signerPosition,snapshot.citizenId],["0900000002","0900000001","buyer@example.com","Giám đốc","000000000000"]);
 const old=orderContractSnapshot({...base,contact_phone:null,contact_email:null,signer_position:null},null,1,50,undefined);
 assert.deepEqual([old.contactPhone,old.email,old.signerPosition,old.citizenId],[undefined,undefined,undefined,undefined]);
});
