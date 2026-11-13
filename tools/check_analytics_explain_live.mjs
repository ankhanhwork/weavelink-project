// One live AI call through localhost Staff -> n8n (counts one n8n execution and a small AI credit). Synthetic dev data.
import assert from 'node:assert/strict';
process.loadEnvFile(new URL('../.env',import.meta.url));
const origin='http://localhost:3001';
assert.equal(process.env.STAFF_ORIGIN,origin);assert.ok(process.env.DEMO_STAFF_PASSWORD);
let cookie;
const post=(path,body)=>fetch(`${origin}${path}`,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(40000)});
try{
 assert.equal((await post('/api/admin/analytics/explain',{result_id:'00000000-0000-4000-8000-000000000001',question:'Vì sao?'})).status,401);
 const login=await post('/api/auth/login',{email:'demo.user01@example.invalid',password:process.env.DEMO_STAFF_PASSWORD});assert.equal(login.status,200);
 cookie=login.headers.get('set-cookie')?.split(';')[0];assert.ok(cookie);
 const overview=await (await fetch(`${origin}/api/admin/analytics`,{headers:{Cookie:cookie}})).json();assert.ok(overview.result_id);
 assert.equal((await post('/api/admin/analytics/explain',{result_id:'00000000-0000-4000-8000-0000000000ff',question:'Vì sao tiền thu ròng khác doanh thu?'})).status,410);
 const response=await post('/api/admin/analytics/explain',{result_id:overview.result_id,question:'Vì sao tiền thu ròng khác doanh thu trong báo cáo này?'}),answer=await response.json();
 assert.equal(response.status,200,answer.error?.code);assert.equal(answer.source.result_id,overview.result_id);
 const shown=[overview.metrics.revenue_vnd,overview.metrics.cash_vnd].filter(v=>typeof v==='number').map(v=>`${v.toLocaleString('vi-VN')} ₫`);
 for(const f of answer.findings)assert.ok(f.evidence.length,'finding without evidence');
 console.log(JSON.stringify({status:'PASS',answer_status:answer.answer_status,findings:answer.findings.length,caveats:answer.caveats.length,cites_report_values:shown.filter(v=>answer.findings.some(f=>f.text.includes(v))).length,answer}));
}finally{if(cookie)await post('/api/auth/logout',{});}
