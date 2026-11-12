import assert from 'node:assert/strict';
process.loadEnvFile(new URL('../.env',import.meta.url));
const origin='http://localhost:3000';assert.equal(process.env.STOREFRONT_ORIGIN,origin);assert.ok(process.env.DEMO_CUSTOMER_PASSWORD);
let cookie;const id=crypto.randomUUID();
const send=(path,body,actor)=>fetch(`${origin}${path}`,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{}),...(actor?{'X-WeaveLink-Customer':actor}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
try{
 const guest=await send('/api/analytics/product-entry',{product_entry_id:id,product_id:id});assert.equal(guest.status,401);
 const login=await send('/api/auth/login',{email:'demo.user07@example.invalid',password:process.env.DEMO_CUSTOMER_PASSWORD});assert.equal(login.status,200);cookie=login.headers.get('set-cookie')?.split(';')[0];assert.ok(cookie);
 const session=await fetch(`${origin}/api/auth/session`,{headers:{Cookie:cookie}});assert.equal(session.status,200);const actor=(await session.json()).user_id;
 const catalog=await fetch(`${origin}/api/catalog`);assert.equal(catalog.status,200);const products=await catalog.json();
 const product=products.products[0].product_id,body={product_entry_id:id,product_id:product};
 const first=await send('/api/analytics/product-entry',body,actor),firstBody=await first.json();assert.equal(first.status,200,firstBody.error?.message);
 const replay=await send('/api/analytics/product-entry',body,actor);assert.equal(replay.status,200);assert.deepEqual(await replay.json(),firstBody);
 assert.equal((await send('/api/analytics/product-entry',body,crypto.randomUUID())).status,409);
 assert.equal((await send('/api/analytics/product-entry',{...body,event_name:'order_created'},actor)).status,422);
 assert.equal((await send('/api/auth/logout',{})).status,200);
 assert.equal((await send('/api/analytics/product-entry',body,actor)).status,401);
 console.log(JSON.stringify({status:'PASS',created_entries:1,replay:'same timestamp',guest_and_revoked:'denied'}));
}finally{if(cookie)await send('/api/auth/logout',{}).catch(()=>{});}
