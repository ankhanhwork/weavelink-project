import assert from 'node:assert/strict';
import {validateAnswer,fallback} from '../apps/storefront/src/lib/copilot-contract.ts';
process.loadEnvFile(new URL('../.env',import.meta.url));
assert.equal(process.env.MFG04_RUN_AI,'1','Explicitly enable the two-call provider batch.');
const origin=process.env.STOREFRONT_ORIGIN;assert.equal(origin,'http://localhost:3000');
let cookie='',attempted=0;
const send=(path,body)=>fetch(origin+path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
async function read(response){const data=await response.json();assert.equal(response.status,200,data.error?.code);return data;}
try{
 attempted++;
 const compared=await read(await send('/api/catalog/copilot',{mode:'compare',product_ids:['5c164018-f3c8-5a17-a8ac-71770c0d0e75','35f37346-e794-57d5-b077-84d35fa8d11f']}));
 const {products,...answer}=compared;validateAnswer(answer,products,4);assert.equal(products.length,2);assert.ok(answer.evidence.length);
 console.log(JSON.stringify({case:'guest_comparison',status:'PASS',products:products.length,evidence:answer.evidence.length}));
 const login=await send('/api/auth/login',{email:'demo.user07@example.invalid',password:process.env.DEMO_CUSTOMER_PASSWORD});await read(login);cookie=login.headers.get('set-cookie').split(';')[0];
 attempted++;
 const missing=await read(await send('/api/catalog/copilot',{mode:'advisory',question:'Áo polo: hãy cho biết chính xác ngày giao hàng và công suất nhà máy tháng này. Chỉ trả lời hai thông tin này.'}));
 const {products:source,...response}=missing;validateAnswer(response,source,4);assert.ok(source.length>0);
 assert.ok(response.answer.includes(fallback),'Missing delivery/capacity facts must use the fixed fallback.');
 console.log(JSON.stringify({case:'unsupported_delivery_capacity',status:'PASS',fixed_fallback:true}));
}finally{
 if(cookie){await read(await send('/api/auth/logout',{}));assert.equal((await send('/api/catalog/copilot',{mode:'advisory',question:'Áo polo'})).status,401);}
 console.log(JSON.stringify({provider_requests_attempted:attempted,automatic_retries:0,raw_content_logged:false}));
}
