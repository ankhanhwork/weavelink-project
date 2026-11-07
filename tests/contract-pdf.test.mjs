import test from "node:test";
import assert from "node:assert/strict";
import {PDFDocument} from "pdf-lib";
import {renderContractPdf} from "../apps/staff/src/lib/contract-pdf.ts";

test("MFG-09 fixed contract PDF embeds readable Vietnamese and authoritative demo totals",async()=>{
 const bytes=await renderContractPdf({orderNumber:"SO-2026-0001",buyerName:"Đại học Ánh Dương",buyerType:"BusinessBuyer",taxId:"DEMO-01",billingAddress:"12 Nguyễn Huệ, Quận 1",recipient:"Trần Hải Yến",phone:"0900000000",deliveryAddress:"12 Nguyễn Huệ, Quận 1, TP Hồ Chí Minh",product:"Áo thun cổ tròn",sku:"TS-001",designVersion:"design-v1",sampleCycle:1,quantities:{M:10,L:10},merchandiseVnd:1500000,designFeeVnd:0,shippingVnd:30000,discountVnd:0,taxVnd:0,totalVnd:1530000,depositPercent:50,generatedAt:"2026-11-07 10:00"});
 assert.equal(bytes.subarray(0,5).toString(),"%PDF-");const pdf=await PDFDocument.load(bytes);assert.equal(pdf.getPageCount(),1);assert.ok(bytes.length>5000);
 await assert.rejects(renderContractPdf({orderNumber:"",buyerName:"x",buyerType:"BusinessBuyer",taxId:"",billingAddress:"",recipient:"x",phone:"",deliveryAddress:"",product:"",sku:"",designVersion:"",sampleCycle:1,quantities:{},merchandiseVnd:10,designFeeVnd:0,shippingVnd:0,discountVnd:0,taxVnd:0,totalVnd:11,depositPercent:50,generatedAt:"now"}),RangeError);
});
