import test from "node:test";
import assert from "node:assert/strict";
import {PDFDocument} from "pdf-lib";
import {renderContractPdf} from "../apps/staff/src/lib/contract-pdf.ts";

test("MFG-09 fixed contract PDF embeds readable Vietnamese and authoritative demo totals",async()=>{
 const bytes=await renderContractPdf({orderNumber:"SO-2026-0001",buyerName:"Đại học Ánh Dương",buyerType:"BusinessBuyer",taxId:"DEMO-01",billingAddress:"12 Nguyễn Huệ, Quận 1",recipient:"Trần Hải Yến",phone:"0900000000",deliveryAddress:"12 Nguyễn Huệ, Quận 1, TP Hồ Chí Minh",product:"Áo thun cổ tròn",sku:"TS-001",designVersion:"design-v1",sampleCycle:1,quantities:{M:10,L:10},merchandiseVnd:1500000,designFeeVnd:0,shippingVnd:30000,discountVnd:0,taxVnd:0,totalVnd:1530000,depositPercent:50,generatedAt:"2026-11-07 10:00"});
 assert.equal(bytes.subarray(0,5).toString(),"%PDF-");const pdf=await PDFDocument.load(bytes);assert.equal(pdf.getPageCount(),1);assert.ok(bytes.length>5000);
 await assert.rejects(renderContractPdf({orderNumber:"",buyerName:"x",buyerType:"BusinessBuyer",taxId:"",billingAddress:"",recipient:"x",phone:"",deliveryAddress:"",product:"",sku:"",designVersion:"",sampleCycle:1,quantities:{},merchandiseVnd:10,designFeeVnd:0,shippingVnd:0,discountVnd:0,taxVnd:0,totalVnd:11,depositPercent:50,generatedAt:"now"}),RangeError);
});
test("MFG-09 renders a flexible-terms contract whose total subtracts the snapshotted incentive",async()=>{
 const bytes=await renderContractPdf({orderNumber:"SO-2026-0099",buyerName:"Buyer",buyerType:"BusinessBuyer",taxId:"T",billingAddress:"A",recipient:"R",phone:"0900000000",deliveryAddress:"D",product:"Polo",sku:"P-1",designVersion:"v1",sampleCycle:1,quantities:{S:100},merchandiseVnd:2800000,designFeeVnd:0,shippingVnd:30000,discountVnd:140000,taxVnd:0,totalVnd:2690000,depositPercent:50,productionTerms:{kind:"Flexible",policyVersion:"MFG10-v4-demo"},generatedAt:"2026-11-10 10:00"});
 assert.ok(bytes.length>1000);
 await assert.rejects(renderContractPdf({orderNumber:"SO-2026-0099",buyerName:"Buyer",buyerType:"BusinessBuyer",taxId:"T",billingAddress:"A",recipient:"R",phone:"0",deliveryAddress:"D",product:"Polo",sku:"P-1",designVersion:"v1",sampleCycle:1,quantities:{S:100},merchandiseVnd:2800000,designFeeVnd:0,shippingVnd:30000,discountVnd:140000,taxVnd:0,totalVnd:2830000,depositPercent:50,generatedAt:"now"}),RangeError);
});
test("MFG-06 BR-008 renders a design-service contract with its fee inside the total",async()=>{
 const base={orderNumber:"SO-2026-0100",buyerName:"Buyer",buyerType:"BusinessBuyer",taxId:"T",billingAddress:"A",recipient:"R",phone:"0900000000",deliveryAddress:"D",product:"Polo",sku:"P-1",designVersion:"v1",sampleCycle:1,quantities:{S:10},merchandiseVnd:1750000,designFeeVnd:300000,shippingVnd:30000,discountVnd:0,taxVnd:0,depositPercent:50,generatedAt:"2026-11-11 10:00"};
 assert.ok((await renderContractPdf({...base,totalVnd:2080000})).length>1000);
 await assert.rejects(renderContractPdf({...base,totalVnd:1780000}),RangeError);
});

test("MFG-09 FR-006 renders template clauses, wrapping long text onto a new page when needed",async()=>{
 const base={orderNumber:"SO-2026-0100",buyerName:"Buyer",buyerType:"BusinessBuyer",taxId:"T",billingAddress:"A",recipient:"R",phone:"0900000000",deliveryAddress:"D",product:"Polo",sku:"P-1",designVersion:"v1",sampleCycle:1,quantities:{S:10},merchandiseVnd:1000000,designFeeVnd:0,shippingVnd:30000,discountVnd:0,taxVnd:0,totalVnd:1030000,depositPercent:50,generatedAt:"2026-11-11 10:00"};
 const short=await renderContractPdf({...base,templateTerms:{name:"Mẫu chuẩn",version:2,text:"Điều 1. Đơn SO-2026-0100.\n\nĐiều 2. Tạm ứng 515.000 VND."}});
 const shortPages=(await PDFDocument.load(short)).getPageCount();assert.ok(shortPages>=1&&shortPages<=2);
 const long=await renderContractPdf({...base,templateTerms:{name:"Mẫu dài",version:1,text:Array.from({length:40},(_,i)=>`Điều ${i+1}. ${"Nội dung điều khoản rất dài cần xuống dòng tự động. ".repeat(3)}`).join("\n")}});
 assert.ok((await PDFDocument.load(long)).getPageCount()>shortPages);
});
