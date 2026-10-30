import assert from "node:assert/strict";
import {login,logout} from "../packages/auth/src/http.ts";
import {productModel,mutateProduct} from "../apps/staff/src/lib/product-admin.ts";
process.loadEnvFile(new URL("../.env",import.meta.url));
const origin=process.env.STAFF_ORIGIN;
assert.ok(["localhost","127.0.0.1"].includes(new URL(origin).hostname),"Use local portal origins for this explicit check.");
let cookie="",fixture;
const req=(body)=>new Request(`${origin}/api/admin/products`,{method:"POST",headers:{Origin:origin,"Content-Type":"application/json",Cookie:cookie},body:JSON.stringify(body)});
const read=async r=>{const b=await r.json();assert.equal(r.status,200,JSON.stringify(b));return b;};
try{
 const signed=await login(req({email:"demo.user01@example.invalid",password:process.env.DEMO_STAFF_PASSWORD}),"Staff");assert.equal(signed.status,200);cookie=signed.headers.get("set-cookie").split(";")[0];
 const p={name:"Synthetic concurrency fixture",sku:`CHECK-${crypto.randomUUID()}`,category:"",branch:"",sub_type:"",description:"",keywords:"",base_unit_price_vnd:0,min_order_quantity:10,max_units_per_order:100,sizes:[],colors:[],materials:[],tiers:[],options:[],areas:[],image_asset_ids:[],template_ids:[]};
 const key=crypto.randomUUID(),body={key,action:"save",product:p};
 const identical=await Promise.all([mutateProduct(req(body)),mutateProduct(req(body))]);
 const first=await read(identical[0]);fixture=first.id;assert.deepEqual(await read(identical[1]),first);
 const races=await Promise.all(["A","B"].map(name=>mutateProduct(req({key:crypto.randomUUID(),action:"save",expected_version:first.version,product:{...p,name}}),fixture)));
 assert.deepEqual(races.map(r=>r.status).sort(),[200,409]);
 const current=await read(await productModel(req({}),fixture));assert.equal(current.version,first.version+1);
 console.log("PASS concurrent identical-key create: same product; concurrent expected-version edits: exactly one winner. Only newly created synthetic Draft is cleaned up.");
}finally{
 if(fixture){const current=await read(await productModel(req({}),fixture));assert.equal(current.status,"Draft");await read(await mutateProduct(req({key:crypto.randomUUID(),action:"delete",expected_version:current.version,confirmed:true}),fixture));}
 if(cookie)assert.equal((await logout(req({}),"Staff")).status,200);
}
