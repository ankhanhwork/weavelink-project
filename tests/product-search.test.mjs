import {test} from "node:test";
import assert from "node:assert/strict";
import {searchProducts,normalize,oneEdit} from "../apps/storefront/src/lib/product-search.ts";
const item=(id,name,category,colors,materials=[])=>({product_id:id,sku:`DEMO-${id}`,name,category,keywords:"đồng phục",colors,materials});
const products=[item("1","Áo sơ mi công sở","Sơ mi",["White"]),item("2","Áo thun cổ tròn","Thun",["Black","White"]),item("3","Áo polo","Polo",["Black"],["cotton"]),item("4","Áo khoác","Khoác",["Navy"],["poly"]),item("5","Quần kaki bảo hộ","Bảo hộ",["Black"],["kaki"])];
test("SC-004 keyword suite uses diacritics, shortened/joined words, single edit, colour/category and SKU",()=>{
  for(const [q,id] of [["ao so mi","1"],["so mi","1"],["somi trang","1"],["aothun","2"],["polp","3"],["polo den","3"],["kaki","5"],["bh","5"],["DEMO-3","3"]])assert.equal(searchProducts(products,q).matches[0]?.product.product_id,id,q);
  assert.equal(normalize("ĐỒ BẢO HỘ"),"do bao ho");
  assert.equal(searchProducts([item("real-shirt","Sơ mi công sở","Sơ mi",["White"])],"ao so mi").matches[0]?.product.product_id,"real-shirt");
});
test("AND never widens a failed token; known polo cannot typo-match poly; synonyms are one-level",()=>{
  assert.deepEqual(searchProducts(products,"polo impossible").matches,[]);
  assert.deepEqual(searchProducts(products,"polo").matches.map(m=>m.product.product_id),["3"]);
  assert.equal(searchProducts(products,"sm white").matches[0].product.product_id,"1");
  assert.deepEqual(searchProducts(products,"ppll").matches,[]);
  assert.ok(oneEdit("polp","polo"));assert.ok(!oneEdit("po","polo"));
});
test("Reasons come only from stored attributes; exact full SKU precedes other relevance",()=>{
  const r=searchProducts(products,"polo den").matches[0];
  assert.ok(r.match_reasons.some(x=>x.type==="colour"&&x.label==="Black"));
  assert.equal(searchProducts(products,"DEMO-4").matches[0].product.product_id,"4");
});
