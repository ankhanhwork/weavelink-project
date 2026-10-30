import {test} from "node:test";
import assert from "node:assert/strict";
import {compareSelection,validateAnswer,technicalAnswer,fallback} from "../apps/storefront/src/lib/copilot-contract.ts";
const p=(id,branch="Đồng phục")=>({product_id:id,product_version:1,branch,facts:{name:id,materials:[{label:"Cotton",profile:{breathability:"High"}}]}});
test("AI selection rejects cross-branch, duplicate and out-of-bounds products",()=>{
 assert.ok(compareSelection([p("a"),p("b")]));for(const v of [[p("a")],[p("a"),p("a")],[p("a"),p("b","Other")],Array.from({length:5},(_,i)=>p(String(i)))])assert.ok(!compareSelection(v));
});
test("Workflow evidence must reference current supplied nonnull facts and bounded candidate IDs",()=>{
 const valid={contract_version:1,answer:"Cotton: High",candidate_product_ids:["a"],evidence:[{product_id:"a",product_version:1,field:"materials"}]};
 assert.equal(validateAnswer(valid,[p("a")],4).answer,valid.answer);
 for(const patch of [{candidate_product_ids:["hidden"]},{evidence:[]},{evidence:[{product_id:"a",product_version:0,field:"materials"}]},{evidence:[{product_id:"a",product_version:1,field:"delivery_date"}]},{evidence:[{product_id:"a",product_version:1,field:"facts.materials"}]}])assert.throws(()=>validateAnswer({...valid,...patch},[p("a")],4));
});
test("Technical answers are selected-material facts; missing evidence gives exact fallback",()=>{
 assert.match(technicalAnswer("Độ thoáng và mồ hôi?",[p("a")]).answer,/Cotton: High/);
 assert.equal(technicalAnswer("wash durability",[p("a")]).answer,fallback);
 assert.equal(technicalAnswer("Hello",[p("a")]),null);
 assert.equal(technicalAnswer("In đa màu trên cotton",[p("a")]).answer,fallback);
 const product=p("a");product.facts.min_order_quantity=10;product.facts.max_units_per_order=100;
 assert.match(technicalAnswer("120 garments",[product]).answer,/exceeds/);
 assert.equal(technicalAnswer("100 garments in 2 days",[product]).answer,fallback);
});

test("Print answers require saved compatibility, warn on unsupported methods and offer only evidenced replacements",()=>{
 const product=p("a");product.facts.print_methods=[{method:{name:"Direct print",compatible_materials_json:["Cotton"],multicolor_support:true,fine_detail_support:true}}];
 assert.match(technicalAnswer("In đa màu",[product]).answer,/Direct print is supported for multiple colours/);
 assert.match(technicalAnswer("Thêu",[product]).answer,/Supported replacement: Direct print/);
 product.facts.materials[0].label="Unknown fabric";
 assert.equal(technicalAnswer("Printing",[product]).answer,fallback);
});
