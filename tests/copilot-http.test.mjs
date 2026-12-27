import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {copilot,copilotHistory} from "../apps/storefront/src/lib/copilot.ts";
const require=createRequire(new URL("../packages/auth/package.json",import.meta.url)),{Pool}=require("pg");
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";
process.env.STOREFRONT_ORIGIN="https://store.example.invalid";
const ids=["00000000-0000-4000-8000-000000000001","00000000-0000-4000-8000-000000000002"];
const memberCookie="__Host-weavelink_customer="+"b".repeat(64);
const products=ids.map(product_id=>({product_id,product_version:1,branch:"Đồng phục",facts:{category:"Thun",name:"Synthetic",materials:[{label:"Cotton",profile:{breathability:"High"}}]}}));
const request=(b,cookie="")=>new Request(`${process.env.STOREFRONT_ORIGIN}/api/catalog/copilot`,{method:"POST",headers:{"Content-Type":"application/json",Origin:process.env.STOREFRONT_ORIGIN,Cookie:cookie},body:JSON.stringify(b)});
function db(t,rows=products,member=false,exchanges=Array.from({length:5},(_,i)=>({question:`old${i}`,answer:"synthetic"}))){const calls=[];t.mock.method(Pool.prototype,"connect",async()=>({async query(sql,values=[]){calls.push({sql,values});
 if(sql.includes("select used from"))return {rows:[{used:0}]};
 if(sql.includes("select count(*)"))return {rows:[{n:0}]};
 if(sql.includes("resolve_session"))return {rows:member?[{user_id:ids[0]}]:[]};
 if(sql.includes("from app_private.catalog_account_conversations"))return {rows:values[1]&&values[1]!==ids[0]?[]:[{conversation_id:ids[0],selection:ids,exchanges,version:2}]};
 if(sql.includes("insert into app_private.catalog_account_conversations"))return {rows:[{version:3}]};
 return {rows:sql.includes("as facts")?(values[0]?rows.filter(p=>values[0].includes(p.product_id)):rows):[]};},release(){}}));return calls;}
test("Guest chat/advisory and malformed compare requests never call a workflow",async t=>{
 db(t);t.mock.method(globalThis,"fetch",()=>{throw new Error("Unexpected workflow execution");});
 for(const b of [{mode:"compare",product_ids:ids},{mode:"compare",product_ids:ids,question:"Hi"},{mode:"advisory",question:"polo"}])assert.equal((await copilot(request(b))).status,401);
 db(t,products,true);
 for(const product_ids of [[ids[0],ids[0]],ids.slice(0,1),[...ids,"00000000-0000-4000-8000-000000000003","00000000-0000-4000-8000-000000000004"]])assert.equal((await copilot(request({mode:"compare",product_ids},memberCookie))).status,422);
});
test("Server revalidates same garment type/current eligibility and handles unconfigured workflow safely",async t=>{
 t.mock.method(globalThis,"fetch",()=>{throw new Error("Unexpected workflow execution");});
 db(t,[products[0],{...products[1],facts:{...products[1].facts,category:"Polo"}}],true);assert.equal((await copilot(request({mode:"compare",product_ids:ids},memberCookie))).status,422);
 db(t,[products[0]],true);assert.equal((await copilot(request({mode:"compare",product_ids:ids},memberCookie))).status,404);
 delete process.env.MFG04_AI_URL;db(t,products,true);assert.equal((await copilot(request({mode:"compare",product_ids:ids},memberCookie))).status,503);
});
test("Authenticated technical follow-up uses stored fields and appends to account history after a single router request",async t=>{
 const calls=db(t,products,true);
 router(t,"compare");
 const r=await copilot(request({mode:"compare",product_ids:ids,question:"breathability"},"__Host-weavelink_customer="+"b".repeat(64)));
 assert.equal(r.status,200);assert.match((await r.json()).answer,/Cotton: High/);
 const history=JSON.parse(calls.find(c=>c.sql.includes("insert into app_private.catalog_account_conversations")).values[2]);
 assert.equal(history.length,1);assert.equal(history.at(-1).question,"breathability");
 assert.ok(calls.some(c=>c.sql.includes("where user_id=$1")&&c.values[0]===ids[0]));
});


function router(t,intent,reply) {
  const names=["MFG04_AI_URL","MFG04_AI_SECRET","MFG04_AI_REQUEST_BUDGET"];
  const previous=names.map(name=>process.env[name]);
  t.after(()=>names.forEach((name,i)=>{if(previous[i]===undefined)delete process.env[name];else process.env[name]=previous[i];}));
  process.env.MFG04_AI_URL="https://ai.example.invalid";
  process.env.MFG04_AI_SECRET="synthetic";
  process.env.MFG04_AI_REQUEST_BUDGET="2";
  t.mock.method(globalThis,"fetch",(_url,{body})=>{
    if(reply)return Response.json(reply(JSON.parse(body)));
    assert.equal(JSON.parse(body).mode,"route");
    return Response.json({intent});
  });
}

test("Rejects long questions before database access or workflow calls",async t=>{
 t.mock.method(globalThis,"fetch",()=>{throw new Error("Unexpected workflow call");});
 const result=await copilot(request({mode:"chat",question:"x".repeat(1001),language:"vi"}));
 assert.equal(result.status,422);
 assert.equal((await result.json()).error.code,"QUESTION_TOO_LONG");
});

test("Router can ask for product selection without generating an answer",async t=>{
 db(t,products,true);router(t,"compare");
 const result=await copilot(request({mode:"chat",question:"Compare two shirts"},"__Host-weavelink_customer="+"b".repeat(64)));
 assert.equal(result.status,200);
 assert.equal((await result.json()).route,"compare");
});

test("The fourth consecutive outside request includes Dony's public contact",async t=>{
 const outside={question:"Unrelated question",answer:"Outside scope",outOfScope:true};
 db(t,products,true,[outside,outside,outside]);router(t,"outside");
 const result=await copilot(request({mode:"chat",question:"Another unrelated question"},"__Host-weavelink_customer="+"b".repeat(64)));
 assert.equal(result.status,200);
 assert.match((await result.json()).answer,/\+84902977756.*dongphuc@dony\.vn/);
});

test("Policy route reports unavailable evidence without inventing a policy",async t=>{
 db(t,products,true);t.mock.method(globalThis,"fetch",()=>{throw new Error("Unexpected workflow execution");});
 const result=await copilot(request({mode:"policy",question:"What is the return policy?"},"__Host-weavelink_customer="+"b".repeat(64)));
 assert.equal(result.status,200);
 const body=await result.json();
 assert.equal(body.route,"policy");
 assert.match(body.answer,/Verified policy information is unavailable/);
});

test("Guest cannot read history or use a chat suggestion",async t=>{
 db(t);
 assert.equal((await copilotHistory(request({}, ""))).status,401);
 assert.equal((await copilot(request({mode:"start_compare"}))).status,401);
});

test("Compare suggestion writes the deterministic reply to this account without calling AI",async t=>{
 const calls=db(t,products,true);
 t.mock.method(globalThis,"fetch",()=>{throw new Error("Unexpected workflow execution");});
 const result=await copilot(request({mode:"start_compare",language:"vi"},memberCookie));
 assert.equal(result.status,200);
 const row=calls.find(c=>c.sql.includes("insert into app_private.catalog_account_conversations"));
 assert.equal(row.values[0],ids[0]);
 assert.match(JSON.parse(row.values[2])[0].answer,/Bạn muốn so sánh/);
});

test("History follows the resolved account across sessions and isolates another account",async t=>{
 const tokens=["a","b","c"].map(x=>x.repeat(64));
 const {tokenHash}=await import("../packages/auth/src/security.ts");
 const accounts=new Map(tokens.map((token,i)=>[tokenHash(token),ids[i===2?1:0]]));
 t.mock.method(Pool.prototype,"connect",async()=>({
   async query(sql,[key]=[]){
     if(sql.includes("resolve_session"))return {rows:[{user_id:accounts.get(key)}]};
     if(!sql.includes("from app_private.catalog_account_conversations"))return {rows:[]};
     assert.match(sql,/where user_id=\$1/);
     return {rows:[{exchanges:[{question:key===ids[0]?"First account":"Second account"}]}]};
   },
   release(){},
 }));
 const history=await Promise.all(tokens.map(async token=>{
   const response=await copilotHistory(request({},`__Host-weavelink_customer=${token}`));
   assert.equal(response.status,200);
   return (await response.json()).exchanges[0].question;
 }));
 assert.deepEqual(history,["First account","First account","Second account"]);
});

test("Follow-up suggestions use the signed-in account's five latest exchanges and a separate AI request",async t=>{
 const exchanges=Array.from({length:6},(_,i)=>({question:`Garment question ${i}`,answer:`Catalog answer ${i}`}));
 db(t,products,true,exchanges);
 router(t,"compare",body=>{
   assert.equal(body.mode,"suggest");
   assert.deepEqual(body.history,exchanges.slice(-5));
   assert.deepEqual(body.products,[]);
   return {suggestions:["Which shirt suits a humid workshop?"]};
 });
 const response=await copilot(request({mode:"suggest",language:"en"},memberCookie));
 assert.equal(response.status,200);
 assert.deepEqual((await response.json()).suggestions,["Which shirt suits a humid workshop?"]);
});

test("A technical comparison follow-up can use stored facts when the router is unavailable",async t=>{
 db(t,products,true);
 router(t,"compare",()=>{throw new Error("Workflow unavailable");});
 const response=await copilot(request({mode:"compare",product_ids:ids,question:"Which survives daily machine washing?"},memberCookie));
 assert.equal(response.status,200);
 assert.match((await response.json()).answer,/Not enough data/);
});

test("After Ask about products, an exact English product name resolves against Published facts without n8n",async t=>{
 const workwear={...products[0],facts:{...products[0].facts,name:"Áo bảo hộ lao động",min_order_quantity:50,sizes:["S","M","L"]}};
 const calls=db(t,[workwear,products[1]],true,[{action:"start_product",question:"Ask about products",answer:"Which product would you like to know more about?"}]);
 const fetch=t.mock.method(globalThis,"fetch",()=>{throw new Error("Unexpected workflow execution");});
 const response=await copilot(request({mode:"chat",question:"workwear shirt"},memberCookie));
 assert.equal(response.status,200);
 const result=await response.json();
 assert.match(result.answer,/Workwear shirt.*50/);
 assert.deepEqual(result.candidate_product_ids,[ids[0]]);
 assert.equal(fetch.mock.callCount(),0);
 assert.ok(calls.some(c=>c.sql.includes("insert into app_private.catalog_account_conversations")));
});

test("New chat creates an empty conversation owned by the authenticated account",async t=>{
 const calls=db(t,products,true);
 const response=await copilot(request({mode:"new_conversation"},memberCookie));
 assert.equal(response.status,201);
 const body=await response.text();
 assert.ok(calls.some(({sql,values})=>sql.includes("insert into app_private.catalog_account_conversations")&&sql.includes("resolve_session")&&values[1]===(JSON.parse(body)).conversation_id));
});

test("An unknown conversation ID cannot open another account's messages",async t=>{
 db(t,products,true);
 const input=new Request(`https://store.example.invalid/api/catalog/copilot?conversation_id=${ids[1]}`,{headers:{Cookie:memberCookie}});
 assert.equal((await copilotHistory(input)).status,404);
});

test("Chat history only lists transcripts with messages and skips action labels for titles",async t=>{
 const calls=db(t,products,true);
 const response=await copilotHistory(request({},memberCookie));
 assert.equal(response.status,200);
 const list=calls.find(({sql})=>sql.includes("as title"));
 assert.ok(list);
 assert.match(list.sql,/jsonb_array_length\(exchanges\) > 0/);
 assert.match(list.sql,/item->>'action' is null/);
 assert.deepEqual(list.values,[ids[0]]);
});

test("Print ordering question takes the policy path even in a product comparison",async t=>{
 const calls=db(t,products,true);
 const fetch=t.mock.method(globalThis,"fetch",()=>{throw new Error("Unexpected workflow execution");});
 const response=await copilot(request({mode:"compare",product_ids:ids,language:"vi",question:"Đặt in như thế nào"},memberCookie));
 assert.equal(response.status,200);
 assert.equal(fetch.mock.callCount(),0);
 const body=await response.json();
 assert.equal(body.route,"policy");
 assert.match(body.answer,/Chưa có.*chính sách/);
 assert.deepEqual(calls.find(c=>c.sql.includes("insert into app_private.catalog_account_conversations")).values[1],ids);
});

test("Comparison saves the table facts alongside its original reply",async t=>{
 const calls=db(t,products,true);
 router(t,"compare",body=>{
   assert.equal(body.mode,"compare");
   return {contract_version:1,answer:"Comparison text",candidate_product_ids:[],evidence:[{product_id:ids[0],product_version:1,field:"materials"}]};
 });
 const response=await copilot(request({mode:"compare",product_ids:ids},memberCookie));
 assert.equal(response.status,200);
 const [stored]=JSON.parse(calls.find(c=>c.sql.includes("insert into app_private.catalog_account_conversations")).values[2]);
 assert.equal(stored.answer,"Comparison text");
 assert.deepEqual(stored.comparison.products.map(p=>p.product_id),ids);
 assert.deepEqual((await response.json()).exchange.comparison,stored.comparison);
});

test("Legacy comparison restores a table only for uniquely matched Published names",async t=>{
 const rows=products.map((p,i)=>({...p,facts:{...p.facts,name:["First shirt","Second shirt"][i]}}));
 db(t,rows,true,[{question:"Compare: First shirt, Second shirt",answer:"Original answer"}]);
 const response=await copilotHistory(request({},memberCookie));
 assert.equal(response.status,200);
 const [exchange]=(await response.json()).exchanges;
 assert.equal(exchange.answer,"Original answer");
 assert.equal(exchange.comparison.fromCurrentCatalog,true);
 assert.deepEqual(exchange.comparison.products.map(p=>p.product_id),ids);
});

test("Enabled policy retrieval sends only the question and uses a sourced response",async t=>{
 db(t,products,true);
 const previous=process.env.MFG04_POLICY_RAG_ENABLED;
 t.after(()=>{if(previous===undefined)delete process.env.MFG04_POLICY_RAG_ENABLED;else process.env.MFG04_POLICY_RAG_ENABLED=previous;});
 process.env.MFG04_POLICY_RAG_ENABLED="true";
 router(t,"policy",body=>{
   assert.equal(body.mode,"policy");
   assert.deepEqual(body.products,[]);
   assert.deepEqual(body.history,[]);
   return {intent:"policy",answer:"Sign in and open the design workspace.",sources:[1]};
 });
 const r=await copilot(request({mode:"policy",question:"How do I order printed uniforms?"},memberCookie));
 assert.equal(r.status,200);
 assert.match((await r.json()).answer,/design workspace[\s\S]*Dony Shopping Guide/);
});

test("Lists Published polos for a Vietnamese catalog question without calling AI",async t=>{
 const polo={...products[0],facts:{...products[0].facts,category:"Polo",name:"Áo polo cổ bẻ"}};
 db(t,[polo,products[1]],true,[{action:"start_product",question:"Ask about products",answer:"Which product?"}]);
 const fetch=t.mock.method(globalThis,"fetch",()=>{throw new Error("Unexpected workflow execution");});
 const response=await copilot(request({mode:"advisory",question:"tôi muốn hỏi bạn có những áo polo nào",language:"en"},memberCookie));
 assert.equal(response.status,200);
 assert.deepEqual((await response.json()).candidate_product_ids,[ids[0]]);
 assert.equal(fetch.mock.callCount(),0);
});

test("A failed AI call leaves a log line with the cause but never the question",async t=>{
 const ask=async()=>{const lines=[];t.mock.method(console,"error",line=>lines.push(line));
  const result=await copilot(request({mode:"chat",question:"polo for someone@example.invalid"},memberCookie));
  assert.equal(result.status,503);assert.doesNotMatch(lines.join(""),/someone@example|polo|secret detail/);
  return lines.map(line=>JSON.parse(line));};
 db(t,products,true);router(t,"product");
 t.mock.method(globalThis,"fetch",async()=>Response.json({error:"secret detail"},{status:500}));
 let [call,chat]=await ask();
 assert.equal(call.message,"ai workflow failed");assert.equal(call.mode,"route");assert.equal(call.status,500);assert.ok(call.duration_ms>=0);
 assert.equal(chat.message,"ai chat failed");
 t.mock.method(globalThis,"fetch",async()=>{throw new DOMException("secret detail","TimeoutError");});
 [call]=await ask();
 assert.equal(call.error,"TimeoutError");assert.equal(call.status,undefined);
});

const chatRequest=(question,language="vi")=>request({mode:"compare",product_ids:ids,question,language},memberCookie);
const priced=products.map(p=>({...p,facts:{...p.facts,tiers:[{from:10,to:49,unit_price_vnd:90000},{from:50,to:null,unit_price_vnd:80000}]}}));
const grounded={contract_version:1,answer:"price_tiers: 90.000 và 80.000",candidate_product_ids:[],evidence:[{product_id:ids[0],product_version:1,field:"tiers"}]};

test("A price question about selected products is answered from them when the router says policy (BUG-45, BUG-46)",async t=>{
 db(t,priced,true);const modes=[];
 router(t,null,b=>{modes.push(b.mode);return b.mode==="route"?{intent:"policy"}:grounded;});
 const r=await copilot(chatRequest("Nếu đặt 49 chiếc và 50 chiếc thì đơn giá khác nhau thế nào?"));
 assert.equal(r.status,200);assert.deepEqual(modes,["route","compare"]);assert.equal((await r.json()).answer,"giá theo số lượng: 90.000 và 80.000");
});
test("An answer that fails the evidence check is asked for once more, then replaced by the fixed fallback (BUG-47)",async t=>{
 db(t,priced,true);let answers=0;
 router(t,null,b=>b.mode==="route"?{intent:"compare"}:++answers===1?{...grounded,evidence:[]}:grounded);
 const second=await copilot(chatRequest("So sánh giúp mình"));
 assert.equal(second.status,200);assert.equal(answers,2);assert.match((await second.json()).answer,/90\.000/);
 t.mock.restoreAll();db(t,priced,true);answers=0;
 router(t,null,b=>b.mode==="route"?{intent:"compare"}:(answers++,{...grounded,evidence:[]}));
 const never=await copilot(chatRequest("So sánh giúp mình"));
 assert.equal(never.status,200);assert.equal(answers,2);assert.match((await never.json()).answer,/^Chưa đủ dữ liệu/);
});
