import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogInput } from "../apps/storefront/src/lib/catalog-input.ts";

const categories=["Áo thun", "Sơ mi"];
test("FR-001: catalog pagination has a default page size and allowlisted sort",()=>{
  assert.deepEqual(catalogInput(new URLSearchParams(),categories),{page:1,pageSize:20,sort:"name",category:null,q:null,size:null,color:null,material:null,minPrice:null,maxPrice:null,styles:false,cat:null,sub:null,industry:null,audience:null,print:null});
  assert.deepEqual(catalogInput(new URLSearchParams("page=2&page_size=100&sort=unit_price_vnd&category=S%C6%A1+mi"),categories),
    {page:2,pageSize:100,sort:"unit_price_vnd",category:"Sơ mi",q:null,size:null,color:null,material:null,minPrice:null,maxPrice:null,styles:false,cat:null,sub:null,industry:null,audience:null,print:null});
});
test("FR-001: invalid paging, unsupported sort and unknown filters never broaden a query",()=>{
  for (const query of ["page=0","page=-1","page=1.5","page=999999999999999999999", "page_size=101", "page_size=0", "sort=unknown", "page=1&page=2", "hidden=true"]) {
    assert.throws(()=>catalogInput(new URLSearchParams(query),categories), {status:400});
  }
  assert.throws(()=>catalogInput(new URLSearchParams("category=Unknown"),categories),{status:422});
});


test("FR-003: search and supported size/color filters are bounded and never broaden", () => {
  const choices={sizes:["M"],colors:["Black"]};
  const input=catalogInput(new URLSearchParams("q=+polo+&size=M&color=Black"),categories,choices);
  assert.equal(input.q,"polo"); assert.equal(input.size,"M"); assert.equal(input.color,"Black");
  assert.throws(()=>catalogInput(new URLSearchParams(`q=${"a".repeat(101)}`),categories,choices),{status:422});
  assert.throws(()=>catalogInput(new URLSearchParams("size=XXXL"),categories,choices),{status:422});
  assert.throws(()=>catalogInput(new URLSearchParams("color=unknown"),categories,choices),{status:422});
  assert.throws(()=>catalogInput(new URLSearchParams("q=one&q=two"),categories,choices),{status:400});
});

test("FR-003/016 price/material/scope constraints reject invalid values",()=>{
  const choices={sizes:[],colors:[],materials:["Cotton"]};
  for(const query of ["min_price=-1","max_price=1.5","min_price=20&max_price=10","material=unknown","scope=unknown","scope=Áo+thun&category=Sơ+mi"])assert.throws(()=>catalogInput(new URLSearchParams(query),categories,choices),{status:422});
  assert.equal(catalogInput(new URLSearchParams("q=polo"),categories).sort,"relevance");
});
