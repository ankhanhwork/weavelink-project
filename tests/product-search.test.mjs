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
test("AND never widens a recognised token; unknown words are reported, not matched; known polo cannot typo-match poly; synonyms are one-level",()=>{
  // MFG-04 5.3 rule 1 (2026-11-23): a word no product can match is ignored and returned, never used to widen.
  const loose=searchProducts(products,"polo impossible");assert.deepEqual(loose.matches.map(m=>m.product.product_id),["3"]);assert.deepEqual(loose.ignored,["impossible"]);
  assert.deepEqual(searchProducts(products,"polo kaki").matches,[]);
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
test("FR-021 advisory intent: the named garment type outranks generic shared words",async()=>{
 const {rankByIntent}=await import("../apps/storefront/src/lib/product-search.ts");
 const p=(id,name,category,keywords)=>({product_id:id,sku:`SKU-${id}`,name,category,keywords,colors:["White"],materials:["100% cotton"]});
 const shirts=Array.from({length:6},(_,i)=>p(`s${i}`,`Áo sơ mi đồng phục công ty ${i}`,"Sơ mi","đồng phục, công ty, công sở"));
 const catalog=[...shirts,p("polo","Áo polo đồng phục","Polo","đồng phục"),p("tee","Áo thun cổ tròn","Áo thun","đồng phục"),p("pants","Quần bảo hộ","Quần","bảo hộ")];
 const top=rankByIntent(catalog,"Cần áo polo và áo thun đồng phục cho công ty",4).map(x=>x.product_id);
 assert.deepEqual(top.slice(0,2).sort(),["polo","tee"]);
 assert.ok(!top.includes("pants"));
 assert.equal(rankByIntent(catalog,"Áo polo",8)[0].product_id,"polo");
 assert.equal(rankByIntent(catalog,"xyz qwv",4).length,0);
});
test("FR-021 advisory reserves a slot for every distinctive garment type the customer names",async()=>{
 const {rankByIntent}=await import("../apps/storefront/src/lib/product-search.ts");
 const p=(id,name,category,keywords)=>({product_id:id,sku:`SKU-${id}`,name,category,keywords,colors:["White"],materials:["100% cotton"]});
 const catalog=[...Array.from({length:9},(_,i)=>p(`polo${i}`,`Áo polo doanh nghiệp ${i}`,"Polo","đồng phục, công ty")),
  ...Array.from({length:3},(_,i)=>p(`tee${i}`,`Áo thun cổ tròn ${i}`,"Áo thun","đồng phục")),
  ...Array.from({length:30},(_,i)=>p(`x${i}`,`Quần bảo hộ ${i}`,"Quần","bảo hộ"))];
 for(const limit of [2,4,8]){const ids=rankByIntent(catalog,"Cần áo polo và áo thun đồng phục cho công ty",limit).map(x=>x.product_id);
  assert.ok(ids.length<=limit);assert.ok(ids.some(id=>id.startsWith("tee")),`limit ${limit}`);assert.ok(ids.some(id=>id.startsWith("polo")),`limit ${limit}`);}
 assert.ok(rankByIntent(catalog,"Áo polo",4).every(x=>x.product_id.startsWith("polo")));
});
