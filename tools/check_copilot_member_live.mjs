import assert from "node:assert/strict";
process.loadEnvFile(new URL("../.env",import.meta.url));
const origin=process.env.STOREFRONT_ORIGIN;assert.ok(["localhost","127.0.0.1"].includes(new URL(origin).hostname));
assert.equal(process.env.MFG04_RUN_AI,"1","Explicitly enable this single advisory-provider check.");
let cookie="",requested=false;
const send=(path,body)=>fetch(`${origin}${path}`,{method:"POST",headers:{Origin:origin,"Content-Type":"application/json",...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(45000)});
const read=async r=>{const b=await r.json();assert.equal(r.status,200,b.error?.code??"Unexpected response");return b;};
try{
 assert.equal((await send("/api/catalog/copilot",{mode:"advisory",question:"Áo sơ mi cho văn phòng"})).status,401);
 const signed=await send("/api/auth/login",{email:"demo.user07@example.invalid",password:process.env.DEMO_CUSTOMER_PASSWORD});assert.equal(signed.status,200);cookie=signed.headers.get("set-cookie").split(";")[0];
 const technical=await read(await send("/api/catalog/copilot",{mode:"compare",product_ids:["5c164018-f3c8-5a17-a8ac-71770c0d0e75","35f37346-e794-57d5-b077-84d35fa8d11f"],question:"Độ thoáng và mồ hôi của từng chất liệu?"}));
 assert.match(technical.answer,/100% cotton: High/);assert.match(technical.answer,/65\/35 cotton-polyester: Medium/);
 console.log("PASS real guest gating and member technical follow-up from saved material facts.");
 requested=true;
 const advisory=await read(await send("/api/catalog/copilot",{mode:"advisory",question:"Tôi cần áo sơ mi cho văn phòng, ưu tiên thoáng khí."}));
 assert.ok(advisory.products.length>0&&advisory.products.length<=4);assert.ok(advisory.candidate_product_ids.length<=4);assert.ok(advisory.answer.trim());assert.ok(advisory.evidence.length);
 console.log(JSON.stringify({member_advisory:true,candidate_count:advisory.products.length,recommendation_count:advisory.candidate_product_ids.length,n8n_calls:1}));
}catch(error){console.error(`FAIL member Copilot: ${error.message}; provider request attempted: ${requested}`);process.exitCode=1;}
finally{if(cookie)assert.equal((await send("/api/auth/logout",{})).status,200);}
