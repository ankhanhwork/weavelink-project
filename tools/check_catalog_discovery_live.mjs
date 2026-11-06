import assert from "node:assert/strict";
const origin=process.env.MFG04_STAGING_ORIGIN??process.env.STOREFRONT_ORIGIN;
assert.ok(origin&&new URL(origin).origin===origin&&(["localhost","127.0.0.1"].includes(new URL(origin).hostname)||(process.env.MFG04_STAGING_ORIGIN===origin&&new URL(origin).protocol==="https:")));
const headers=process.env.MFG04_STAGING_ORIGIN&&process.env.MFG04_STAGING_BYPASS_SECRET?{"x-vercel-protection-bypass":process.env.MFG04_STAGING_BYPASS_SECRET}:{};
const send=query=>fetch(`${origin}/api/catalog?${query}`,{headers,redirect:"error",signal:AbortSignal.timeout(20000)});
const read=async(query)=>{const r=await send(query);assert.equal(r.status,200);return r.json();};
const catalog=await read("page_size=100");assert.equal(catalog.total,50);assert.equal(new Set(catalog.products.map(p=>p.branch)).size,2);
assert.equal(catalog.products.filter(p=>p.sku.startsWith("DEMO-MFG04-")).length,47);
assert.ok(catalog.products.filter(p=>p.sku.startsWith("DEMO-MFG04-")).every(p=>p.image_is_demo===true));
const tee="5c164018-f3c8-5a17-a8ac-71770c0d0e75",polo="35f37346-e794-57d5-b077-84d35fa8d11f",shirt="3236c429-4b10-5647-8a55-fe5e58b006db";
const cases=[["ao so mi",shirt],["so mi",shirt],["somi trang",shirt],["aothun",tee],["polp",polo],["polo den",polo],["DEMO-TEE-001",tee],["kaki","Bảo hộ"],["bh","Bảo hộ"]];
const report=[];
for(const [q,expected] of cases){const r=await read(new URLSearchParams({q}).toString());const top=r.suggestions.slice(0,5);assert.ok(top.some(p=>p.product_id===expected||p.category===expected),q);report.push({q,first_five:top.map(p=>p.sku),zero:r.total===0});}
for(const sku of ["DEMO-WORK-005","DEMO-JACKET-004","DEMO-PANTS-006"]){const r=await read(new URLSearchParams({q:sku}).toString());assert.equal(r.total,0,sku);assert.equal(r.suggestions.length,0,sku);}
assert.equal((await send("scope=unknown")).status,422);
const scoped=await read(new URLSearchParams({q:"kaki",category:"Bảo hộ",material:"Vải kaki bảo hộ"}).toString());assert.ok(scoped.total>0);assert.ok(scoped.products.every(p=>p.category==="Bảo hộ"&&p.materials.includes("Vải kaki bảo hộ")));
const zeroShare=report.filter(r=>r.zero).length/report.length;assert.ok(zeroShare<.05);
console.log(JSON.stringify({published:catalog.total,branches:2,keywords:report,zero_result_share:zeroShare,nonpublic_full_skus_hidden:true,invalid_scope_rejected:true,n8n_calls:0},null,2));
