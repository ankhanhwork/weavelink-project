import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {reserveAiCall,releaseAiCall} from "../apps/storefront/src/lib/copilot-budget.ts";
const require=createRequire(new URL("../packages/auth/package.json",import.meta.url)),{Pool}=require("pg");
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";
test("AI budget is opt-in and rejects allowances above the trial ceiling without database access",async t=>{
 t.mock.method(Pool.prototype,"connect",()=>{throw new Error("Unexpected DB call");});
 for(const limit of [undefined,"0","1001","1.5","-1"]){if(limit===undefined)delete process.env.MFG04_AI_REQUEST_BUDGET;else process.env.MFG04_AI_REQUEST_BUDGET=limit;assert.equal(await reserveAiCall("https://workflow.example.invalid"),null);}
});
test("AI budget reservation locks the global counter, caps in-flight requests and never refunds attempted runs",async t=>{
 const calls=[];let used=1,active=0;process.env.MFG04_AI_REQUEST_BUDGET="2";
 t.mock.method(Pool.prototype,"connect",async()=>({async query(sql,values=[]){calls.push({sql,values});if(sql.includes("select used"))return {rows:[{used}]};if(sql.includes("count(*)"))return {rows:[{n:active}]};return {rows:[]};},release(){}}));
 const id=await reserveAiCall("https://workflow.example.invalid");assert.match(id,/^[a-f0-9-]{36}$/);
 assert.ok(calls.some(c=>c.sql.includes("for update")));assert.ok(calls.some(c=>c.sql.includes("used=used+1")));
 await releaseAiCall(id);assert.ok(!calls.some(c=>c.sql.includes("used=used-1")));
 used=2;assert.equal(await reserveAiCall("https://workflow.example.invalid"),null);
 used=0;active=2;assert.equal(await reserveAiCall("https://workflow.example.invalid"),null);
});
test("A short overlap waits for a free place instead of reporting a used-up allowance (BUG-47)",async t=>{
 let active=2,reads=0;process.env.MFG04_AI_REQUEST_BUDGET="5";
 t.mock.method(Pool.prototype,"connect",async()=>({async query(sql){if(sql.includes("select used"))return {rows:[{used:0}]};if(sql.includes("count(*)")){if(++reads===2)active=0;return {rows:[{n:active}]};}return {rows:[]};},release(){}}));
 assert.match(await reserveAiCall("https://workflow.example.invalid",undefined,undefined,undefined,3),/^[a-f0-9-]{36}$/);assert.equal(reads,2);
});
