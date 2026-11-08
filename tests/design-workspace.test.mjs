import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {designWorkspace} from '../apps/staff/src/lib/design-workspace.ts';
const require=createRequire(new URL('../packages/auth/package.json',import.meta.url));
const {Pool}=require('pg');
process.env.DATABASE_URL='postgresql://weavelink_web:synthetic@db.example.invalid/postgres';
process.env.STAFF_ORIGIN='https://staff.example.invalid';
const cookie='__Host-weavelink_staff='+'a'.repeat(64),id=()=>crypto.randomUUID();
const request=(body,extra={})=>new Request('https://staff.example.invalid/api/consultant/design-workspace',{method:'POST',headers:{cookie,origin:process.env.STAFF_ORIGIN,'content-type':'application/json','idempotency-key':id(),...extra},body:JSON.stringify(body)});

test('S29 workspace rejects cross-origin writes and malformed commands',async t=>{
 t.mock.method(Pool.prototype,'connect',async()=>({query:async()=>({rows:[]}),release(){}}));
 const cmd={action:'share',request_id:id(),design_id:id(),expected_version:1};
 assert.equal((await designWorkspace(request(cmd,{origin:'https://evil.example.invalid'}))).status,403);
 assert.equal((await designWorkspace(request({...cmd,unexpected:true}))).status,422);
 assert.equal((await designWorkspace(request(cmd,{'idempotency-key':'invalid'}))).status,422);
 assert.equal((await designWorkspace(new Request('https://staff.example.invalid/api/consultant/design-workspace',{method:'POST'}))).status,401);
});

test('S29 workspace passes only the hashed Staff session to the secured RPC',async t=>{
 const calls=[];t.mock.method(Pool.prototype,'connect',async()=>({query:async(sql,args)=>{calls.push({sql,args});if(sql.includes('staff_design_workspace'))return {rows:[{result:{design_id:'ok'}}]};return {rows:[]};},release(){}}));
 const body={action:'share',request_id:id(),design_id:id(),expected_version:1};
 const response=await designWorkspace(request(body));assert.equal(response.status,200);
 const call=calls.find(c=>c.sql.includes('staff_design_workspace'));assert.match(call.args[0],/^[a-f0-9]{64}$/);assert.notEqual(call.args[0],'a'.repeat(64));assert.ok(calls.some(c=>c.sql==='commit'));
});

test('S29 customer import requires product options and routes the validated action to its scoped RPC',async t=>{
 const calls=[];t.mock.method(Pool.prototype,'connect',async()=>({query:async(sql,args)=>{calls.push({sql,args});if(sql.includes('staff_customer_design_action'))return {rows:[{result:{design_id:'imported',source:'CustomerProvidedImport',review_state:'Draft'}}]};return {rows:[]};},release(){}}));
 const body={action:'import',lead_id:id(),product_version_id:id(),material_id:id(),print_method_id:id(),channel:'Zalo',asset_id:id(),side:'Front',x:0,y:0,width:10,height:10};
 const response=await designWorkspace(request(body));assert.equal(response.status,200);const call=calls.find(c=>c.sql.includes('staff_customer_design_action'));assert.ok(call);assert.match(call.args[0],/^[a-f0-9]{64}$/);assert.equal(call.args[1],'import');
 const invalid=await designWorkspace(request({...body,print_method_id:''}));assert.equal(invalid.status,422);assert.equal(calls.filter(c=>c.sql.includes('staff_customer_design_action')).length,1);
});
