import assert from "node:assert/strict";
process.loadEnvFile(new URL("../.env",import.meta.url));
const staff=process.env.STAFF_ORIGIN,store=process.env.STOREFRONT_ORIGIN;
for(const origin of [staff,store])assert.ok(["localhost","127.0.0.1"].includes(new URL(origin).hostname),"Use explicit local app origins.");
let cookie="",fixture;
const send=(path,body,token=cookie)=>fetch(`${staff}${path}`,{method:body===undefined?"GET":"POST",headers:{Origin:staff,"Content-Type":"application/json",...(token?{Cookie:token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(15000)});
const read=async r=>{const b=await r.json();assert.equal(r.status,200,JSON.stringify(b));return b;};
try{
 const login=await send("/api/auth/login",{email:"demo.user01@example.invalid",password:process.env.DEMO_STAFF_PASSWORD});assert.equal(login.status,200);cookie=login.headers.get("set-cookie").split(";")[0];
 assert.equal((await send("/api/admin/products/config",undefined,"")).status,401);
 const config=await read(await send("/api/admin/products/config"));assert.ok(config.choices.templates.length>=2);
 const listing=await read(await send("/api/admin/products"));assert.ok(listing.total>=1);
 const p={name:"HTTP synthetic Draft",sku:`HTTP-${crypto.randomUUID()}`,category:"",branch:"",sub_type:"",description:"",keywords:"",base_unit_price_vnd:0,min_order_quantity:10,max_units_per_order:100,sizes:[],colors:[],materials:[],tiers:[],options:[],areas:[],image_asset_ids:[],template_ids:[]};
 const body={key:crypto.randomUUID(),action:"save",product:p};
 const created=await read(await send("/api/admin/products",body));fixture=created.id;
 assert.deepEqual(await read(await send("/api/admin/products",body)),created);
 const model=await read(await send(`/api/admin/products/${fixture}`));assert.equal(model.product.name,p.name);
 for(const suffix of ["edit","design-rules"]){const r=await fetch(`${staff}/admin/products/${fixture}/${suffix}`,{headers:{Cookie:cookie}});assert.equal(r.status,200);assert.match(await r.text(),/class="admin-products"/);}
 const updated=await read(await send(`/api/admin/products/${fixture}`,{key:crypto.randomUUID(),action:"save",expected_version:model.version,product:{...model.product,name:"HTTP updated Draft"}}));assert.equal(updated.version,2);
 assert.equal((await fetch(`${store}/api/catalog/${fixture}`)).status,404);
 const catalog=await fetch(`${store}/api/catalog?q=somi+trang&color=White`);assert.equal(catalog.status,200);const results=await catalog.json();assert.ok(results.total>=1);assert.ok(results.products.some(p=>p.product_id==="3236c429-4b10-5647-8a55-fe5e58b006db"));assert.match(results.products[0].name,/Sơ mi/);
 assert.equal((await fetch(`${store}/api/catalog?category=unknown`)).status,422);
 assert.equal((await fetch(`${store}/api/catalog/copilot`,{method:"POST",headers:{Origin:store,"Content-Type":"application/json"},body:JSON.stringify({mode:"advisory",question:"synthetic"})})).status,401);
 console.log("PASS real HTTP: SalesAdmin authorization, S17 Draft creation, retry, S18 edit/model, S19 route, nonpublic 404, actual Finder/filter result and invalid-scope rejection. No workflow execution requested.");
}finally{
 if(fixture){const model=await read(await send(`/api/admin/products/${fixture}`));assert.equal(model.status,"Draft");await read(await send(`/api/admin/products/${fixture}`,{key:crypto.randomUUID(),action:"delete",expected_version:model.version,confirmed:true}));}
 if(cookie)assert.equal((await send("/api/auth/logout",{})).status,200);
}
