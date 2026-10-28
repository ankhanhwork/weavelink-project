import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogInput } from "../apps/storefront/src/lib/catalog-input.ts";

const categories=["Áo thun", "Sơ mi"];
test("FR-001: catalog pagination has a default page size and allowlisted sort",()=>{
  assert.deepEqual(catalogInput(new URLSearchParams(),categories),{page:1,pageSize:20,sort:"name",category:null});
  assert.deepEqual(catalogInput(new URLSearchParams("page=2&page_size=100&sort=unit_price_vnd&category=S%C6%A1+mi"),categories),
    {page:2,pageSize:100,sort:"unit_price_vnd",category:"Sơ mi"});
});
test("FR-001: invalid paging, unsupported sort and unknown filters never broaden a query",()=>{
  for (const query of ["page=0","page=-1","page=1.5","page=999999999999999999999", "page_size=101", "page_size=0", "sort=unknown", "page=1&page=2", "hidden=true"]) {
    assert.throws(()=>catalogInput(new URLSearchParams(query),categories), {status:400});
  }
  assert.throws(()=>catalogInput(new URLSearchParams("category=Unknown"),categories),{status:422});
});
