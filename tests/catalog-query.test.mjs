import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {test} from "node:test";
import {readCatalog,readProduct} from "../apps/storefront/src/lib/catalog-query.ts";
import {catalogImageSrc} from "../apps/storefront/src/lib/catalog-presentation.ts";
const require=createRequire(new URL("../packages/auth/package.json",import.meta.url)),{Pool}=require("pg");
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";
const product=(i,extra={})=>({product_id:String(i),sku:"WL-POLO-101",name:"Áo polo",image_id:"00000000-0000-4000-8000-000000000099",category:"Polo",keywords:"đồng phục",base_unit_price_vnd:"100000",sizes:["M"],colors:["Black"],materials:["100% cotton"],created_at:"2026-01-01",...extra});
function database(t,rows=[]){const calls=[];t.mock.method(Pool.prototype,"connect",async()=>({async query(sql,values=[]){calls.push({sql,values});return {rows:sql.includes("select p.product_id")?rows:[]};},release(){}}));return calls;}
test("FR-001/012..017: one current Published snapshot drives totals, suggestions and empty pages",async t=>{
 const calls=database(t,[product(1,{name:"Áo polo kiểu 1"}),product(2,{name:"Áo polo kiểu 2"}),product(3,{name:"Áo polo kiểu 3"})]);
 const result=await readCatalog(new URLSearchParams("q=polo&page=3&page_size=2"));
 assert.equal(result.total,3);assert.equal(result.products.length,0);assert.equal(result.suggestions.length,3);
 assert.ok(calls.some(c=>c.sql.includes("set local role weavelink_catalog")));
 assert.ok(calls.some(c=>c.sql.includes("isolation level repeatable read")));
 const query=calls.find(c=>c.sql.includes("select p.product_id"));
 assert.match(query.sql,/p.status='Published'/);assert.match(query.sql,/v.version=p.current_version/);
 assert.match(query.sql,/join app_private.assets/);assert.match(query.sql,/product_sizes/);assert.match(query.sql,/product_colors/);
});
test("FR-003/010: hard filters constrain count, grid and capped suggestions identically",async t=>{
 database(t,[product(1),product(2,{colors:["White"]}),product(3,{base_unit_price_vnd:"200000"}),product(4,{category:"Thun"})]);
 const result=await readCatalog(new URLSearchParams("q=polo&category=Polo&size=M&color=Black&material=100%25+cotton&min_price=90000&max_price=150000"));
 assert.equal(result.total,1);assert.equal(result.products[0].product_id,"1");assert.equal(result.suggestions[0].product_id,"1");
 assert.equal(result.products[0].base_unit_price_vnd,100000);
});
test("FR-013/014: featured cap four, results cap ten; no-match never substitutes products",async t=>{
 database(t,Array.from({length:15},(_,i)=>product(i,{name:`Áo polo kiểu ${i}`})));
 assert.equal((await readCatalog(new URLSearchParams())).suggestions.length,4);
 const all=await readCatalog(new URLSearchParams("q=polo"));assert.equal(all.total,15);assert.equal(all.suggestions.length,10);
 const empty=await readCatalog(new URLSearchParams("q=unrelated"));assert.equal(empty.total,0);assert.deepEqual(empty.suggestions,[]);
});
// Owner decision 2026-11-24: suggestions list each garment style once; same-style products collapse into one entry.
test("Search suggestions: products of one style appear once with the style's colours and lowest price",async t=>{
 database(t,[product(1,{colors:["Black"]}),product(2,{name:"Áo polo · Demo 2",colors:["White"],base_unit_price_vnd:"90000"})]);
 const r=await readCatalog(new URLSearchParams("q=polo"));
 assert.equal(r.suggestions.length,1);assert.equal(r.suggestion_total,1);assert.deepEqual(r.suggestions[0].colors.sort(),["Black","White"]);assert.equal(r.suggestions[0].base_unit_price_vnd,90000);
});
test("FR-001/002: every Published product is listed and paged; choices and keywords follow real products",async t=>{
 database(t,Array.from({length:25},(_,i)=>product(i,{sku:`NEW-SKU-${i}`})));
 const page=await readCatalog(new URLSearchParams("page=3&page_size=10"));
 assert.equal(page.total,25);assert.equal(page.products.length,5);
 assert.deepEqual(page.categories,["Polo"]);assert.deepEqual(page.popular_keywords,["polo"]);
});
test("S14: names come from the database, facet counts are exposed and the studio image stays",async t=>{
 database(t,[product(1),product(2,{category:"Thun",sizes:["M","L"],colors:["White"]})]);
 const result=await readCatalog(new URLSearchParams("sort=name"));
 assert.equal(result.products.find(p=>p.product_id==="1").name,"Áo polo");
 assert.match(result.products.find(p=>p.product_id==="1").catalog_image_url,/^\/images\/catalog\//);
 assert.deepEqual(result.facets.categories,{Polo:1,Thun:1});assert.equal(result.facets.sizes.M,2);assert.equal(result.facets.colors.White,1);
});
test("FR-001/016: invalid constraints cause no database query, including unavailable configured options",async t=>{
 const calls=database(t);
 await assert.rejects(readCatalog(new URLSearchParams("category=unknown")),{status:422});
 assert.equal(calls.length,0);
 assert.equal((await readCatalog(new URLSearchParams("category=Polo&color=Black"))).total,0);
});
test("FR-002: malformed/nonpublic detail cannot leak, integer options and safe images retained",async t=>{
 const calls=database(t);assert.equal(await readProduct("invalid"),null);assert.equal(calls.length,0);
 assert.equal(await readProduct("00000000-0000-4000-8000-000000000001"),null);
 database(t,[{base_unit_price_vnd:"100000",sizes:["M"],colors:["Black"],materials:[{label:"Cotton",surcharge_vnd:"20000"}],options:[{type:"PrintSide",value:"Front",surcharge_vnd:"5000"}],tiers:[{from:1,to:49,unit_price_vnd:"90000"}],safe_image_ids:[]}]);
 const detail=await readProduct("00000000-0000-4000-8000-000000000001");
 assert.equal(detail.materials[0].surcharge_vnd,20000);assert.equal(detail.tiers[0].unit_price_vnd,90000);
});
test("S01/S14: every product gets an image, studio first and database image otherwise",()=>{
 assert.equal(catalogImageSrc({catalog_image_url:"/images/catalog/x.webp",image_id:"a"}),"/images/catalog/x.webp");
 assert.equal(catalogImageSrc({image_id:"a"}),"/api/catalog/images/a");
 assert.equal(catalogImageSrc({image_id:null}),undefined);
});
test("Catalog style view: one card per garment style of every line (jackets included, MFG-04 5.6.1), representative is the base SKU, other callers keep the product list",async t=>{
 const rows=[product(1,{name:"Áo polo",category:"Polo",base_unit_price_vnd:"175000",materials:["100% cotton","65/35 cotton-polyester"]}),product(2,{name:"Áo polo · Demo 1",category:"Polo",base_unit_price_vnd:"170000",materials:["100% cotton"]}),product(3,{name:"Áo polo · Demo 2",category:"Polo",base_unit_price_vnd:"180000",materials:["Polyester chống nhăn"]}),product(4,{name:"Áo khoác · Demo 1",category:"Khoác"}),product(5,{name:"Áo polo cổ bẻ",category:"Polo",base_unit_price_vnd:"190000"})];
 database(t,rows);
 const styled=await readCatalog(new URLSearchParams("view=styles"));
 assert.equal(styled.total,3);
 const card=styled.products.find(p=>p.style_name==="Áo polo");
 assert.equal(card.product_id,"1");assert.equal(card.variant_count,3);assert.equal(card.price_from,170000);
 assert.deepEqual(card.style_materials,["100% cotton","65/35 cotton-polyester","Polyester chống nhăn"]);
 assert.deepEqual(styled.categories,["Polo","Khoác"]);
 database(t,rows);
 assert.equal((await readCatalog(new URLSearchParams())).total,5);
});
test("Catalog style view: canonical Polo and Shirt styles use their display names and absorb same-named products",async t=>{
 database(t,[product(1,{name:"Áo polo doanh nghiệp",base_unit_price_vnd:"175000"}),product(2,{name:"Áo polo doanh nghiệp · Demo 1",base_unit_price_vnd:"175000"}),product(3,{name:"Áo polo cổ bẻ",base_unit_price_vnd:"180000"}),product(4,{name:"Sơ mi công sở",category:"Sơ mi",base_unit_price_vnd:"200000"})]);
 const styled=await readCatalog(new URLSearchParams("view=styles"));
 assert.deepEqual(styled.products.map(p=>[p.style_name,p.product_id,p.variant_count]).sort(),[["Áo polo cổ bẻ","1",3],["Áo sơ mi tay dài","4",1]]);
});
test("Catalog style view: the canonical T-shirt style is shown as short sleeve and absorbs the straight-fit duplicate",async t=>{
 database(t,[product(1,{name:"Áo thun cổ tròn",category:"Thun",base_unit_price_vnd:"150000"}),product(2,{name:"Áo thun cổ tròn · Demo 1",category:"Thun",base_unit_price_vnd:"150000"}),product(3,{name:"Áo thun cổ tròn dáng suông",category:"Thun",base_unit_price_vnd:"155000"}),product(4,{name:"Áo thun cổ tròn tay dài",category:"Thun",base_unit_price_vnd:"175000"})]);
 const styled=await readCatalog(new URLSearchParams("view=styles"));
 assert.deepEqual(styled.products.map(p=>[p.style_name,p.product_id,p.variant_count]).sort(),[["Áo thun cổ tròn tay dài","4",1],["Áo thun cổ tròn tay ngắn","1",3]]);
});
// BUG-17: without `view=styles` the price sorts must order by price, not fall through to creation date.
test("Price sort orders the full product list by price in both directions",async t=>{
 database(t,[product(1,{name:"Áo polo A",base_unit_price_vnd:"300000",created_at:"2026-12-03"}),product(2,{name:"Áo polo B",base_unit_price_vnd:"100000",created_at:"2026-12-01"}),product(3,{name:"Áo polo C",base_unit_price_vnd:"200000",created_at:"2026-12-02"})]);
 const ids=async sort=>(await readCatalog(new URLSearchParams(`sort=${sort}`))).products.map(p=>p.product_id);
 assert.deepEqual(await ids("unit_price_vnd"),["2","3","1"]);
 assert.deepEqual(await ids("price_desc"),["1","3","2"]);
 assert.deepEqual(await ids("created_at"),["1","3","2"]);
});
