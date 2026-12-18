import assert from 'node:assert/strict';
import {validateConfiguration} from '../packages/domain/design/model.ts';
process.loadEnvFile(new URL('../.env',import.meta.url));
const origin='http://localhost:3000';assert.equal(process.env.STOREFRONT_ORIGIN,origin);
let cookie;
const read=path=>fetch(origin+path,{headers:cookie?{Cookie:cookie}:{},signal:AbortSignal.timeout(30000)});
const send=(path,body,extra={})=>fetch(origin+path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{}),...extra},body:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
async function json(response,status=200){const body=await response.json();assert.equal(response.status,status,body.error?.code);return body;}
try{
 assert.equal((await send('/api/analytics/journey',{})).status,401);
 const login=await send('/api/auth/login',{email:'demo.user07@example.invalid',password:process.env.DEMO_CUSTOMER_PASSWORD});await json(login);cookie=login.headers.get('set-cookie')?.split(';')[0];assert.ok(cookie);
 const actor=(await json(await read('/api/auth/session'))).user_id;
 // --flexible uses the merge-enabled synthetic product and submits through the MFG-10 replacement quote.
 const flexible=process.argv.includes('--flexible'),product=flexible?'ac3781b9-fb2a-45f8-a60d-3c542b107590':'35f37346-e794-57d5-b077-84d35fa8d11f',entry=crypto.randomUUID(),journey=crypto.randomUUID();
 const headers={'X-WeaveLink-Customer':actor};
 await json(await send('/api/analytics/product-entry',{product_entry_id:entry,product_id:product},headers));
 const input={journey_id:journey,product_id:product,template:'self_design',product_entry_id:entry};
 const first=await json(await send('/api/analytics/journey',input,headers));
 assert.deepEqual(await json(await send('/api/analytics/journey',input,headers)),first);
 assert.equal((await send('/api/analytics/journey',{...input,product_entry_id:crypto.randomUUID()},headers)).status,409);
 assert.equal((await send('/api/analytics/journey',input,{'X-WeaveLink-Customer':crypto.randomUUID()})).status,409);
 const rules=(await json(await read(`/api/designs/workspace?product_id=${product}`))).rules;
 let configuration;
 for(const material of rules.materials)for(const method of rules.methods){const candidate={color:rules.colors[0],material,print_method:method.id,placements:[]};try{validateConfiguration(candidate,rules);configuration=candidate;}catch{}}
 assert.ok(configuration);
 const payload={product_id:product,product_version_id:rules.product_version_id,expected_version:0,configuration,upload_tickets:[]},key=crypto.randomUUID();
 const saved=await json(await send('/api/designs',payload,{'Idempotency-Key':key,'X-WeaveLink-Journey':journey}));
 assert.deepEqual(await json(await send('/api/designs',payload,{'Idempotency-Key':key,'X-WeaveLink-Journey':journey})),saved);
 assert.equal((await json(await read(`/api/analytics/journey?design_id=${saved.design_id}`))).journey_id,journey);
 if(process.argv.includes('--checkout')){
  const checkout=await json(await send('/api/analytics/checkout',{journey_id:journey,design_id:saved.design_id},headers));
  assert.deepEqual(await json(await send('/api/analytics/checkout',{journey_id:journey,design_id:saved.design_id},headers)),checkout);
  const orderable=(await json(await read(`/api/orders/new?design_id=${saved.design_id}`))).design;
  const quantities=Object.fromEntries(orderable.sizes.map((size,i)=>[size,i===0?orderable.min_order_quantity:0]));
  const buyer={design_id:saved.design_id,recipient_name:'Synthetic Journey Contact',phone:'0900000000',address_line:'Synthetic test address',ward:'Phường Sài Gòn',province:'Thành phố Hồ Chí Minh',country:'VN',contact_phone:'0900000000',contact_email:'buyer@example.com',signer_position:'Director',buyer_type:'BusinessBuyer',buyer_legal_name:'Synthetic Journey Company',buyer_tax_id:'SYNTHETIC-JOURNEY-ONLY',billing_address:'Synthetic billing address',size_quantities:quantities};
  const quoteKey=crypto.randomUUID(),quote=await json(await send('/api/orders/quote',buyer,{'Idempotency-Key':quoteKey,'X-WeaveLink-Journey':journey}),201);
  assert.deepEqual(await json(await send('/api/orders/quote',buyer,{'Idempotency-Key':quoteKey,'X-WeaveLink-Journey':journey})),quote);
  let submitted=quote.quote_id;
  if(flexible){
   assert.equal(quote.flexible_offer?.eligible,true,'synthetic flexible offer must be eligible');
   const choice=await json(await send(`/api/orders/quote/${quote.quote_id}/production-choice`,{merge_opt_in:true,accepted_policy_version:quote.flexible_offer.policy_version},{'Idempotency-Key':crypto.randomUUID()}),201);
   assert.notEqual(choice.quote_id,quote.quote_id);assert.equal(choice.merge_opt_in,true);submitted=choice.quote_id;
  }
  const orderKey=crypto.randomUUID(),order=await json(await send('/api/orders',{quote_id:submitted},{'Idempotency-Key':orderKey}),201);
  assert.deepEqual(await json(await send('/api/orders',{quote_id:submitted},{'Idempotency-Key':orderKey})),order);
  assert.equal(order.status,'AwaitingDigitalApproval');
  console.log(JSON.stringify({checkout_evidence:{journey_id:journey,design_id:saved.design_id,quote_id:quote.quote_id,submitted_quote_id:submitted,flexible,order_id:order.order_id}}));
 }
 const second=crypto.randomUUID();await json(await send('/api/analytics/journey',{journey_id:second,product_id:product,template:'self_design'},headers));
 await json(await send('/api/designs',{...payload,design_id:saved.design_id,expected_version:1},{'Idempotency-Key':crypto.randomUUID(),'X-WeaveLink-Journey':second}));
 assert.equal((await json(await read(`/api/analytics/journey?design_id=${saved.design_id}`))).journey_id,journey);
 await json(await send('/api/auth/logout',{}));assert.equal((await read(`/api/analytics/journey?design_id=${saved.design_id}`)).status,401);
 console.log(JSON.stringify({status:'PASS',synthetic_entries:1,synthetic_journeys:2,synthetic_designs:1,versions:2,order_writes:process.argv.includes('--checkout')?1:0,replay_and_immutable_origin:true}));
}finally{if(cookie)await send('/api/auth/logout',{}).catch(()=>{});}
