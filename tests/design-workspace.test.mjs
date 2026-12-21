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
 const cmd={action:'publish',lead_id:id(),request_id:id(),expected_version:0,front_asset_id:id(),back_asset_id:id(),logo_asset_id:id(),side:'Front',material:'Cotton',print_method:id()};
 assert.equal((await designWorkspace(request(cmd,{origin:'https://evil.example.invalid'}))).status,403);
 assert.equal((await designWorkspace(request({...cmd,unexpected:true}))).status,422);
 assert.equal((await designWorkspace(request(cmd,{'idempotency-key':'invalid'}))).status,422);
 assert.equal((await designWorkspace(new Request('https://staff.example.invalid/api/consultant/design-workspace',{method:'POST'}))).status,401);
});

test('S29 workspace passes only the hashed Staff session to the secured RPC',async t=>{
 const calls=[];t.mock.method(Pool.prototype,'connect',async()=>({query:async(sql,args)=>{calls.push({sql,args});if(sql.includes('staff_publish_final_design'))return {rows:[{result:{design_id:'ok'}}]};return {rows:[]};},release(){}}));
 const body={action:'publish',lead_id:id(),request_id:id(),expected_version:0,front_asset_id:id(),back_asset_id:id(),logo_asset_id:id(),side:'Front',material:'Cotton',print_method:id()};
 const response=await designWorkspace(request(body));assert.equal(response.status,200);
 // Owner decision 2026-12-19: the in-app review commands are gone and a final design needs both garment images.
 for(const action of ['share','reply','create_version'])assert.equal((await designWorkspace(request({...body,action}))).status,422);
 assert.equal((await designWorkspace(request({...body,back_asset_id:undefined}))).status,422);
 // Other final files (a technical drawing, for example): up to five.
 assert.equal((await designWorkspace(request({...body,extra_asset_ids:[id()]}))).status,200);
 assert.equal((await designWorkspace(request({...body,extra_asset_ids:[id(),id(),id(),id(),id(),id()]}))).status,422);
 const call=calls.find(c=>c.sql.includes('staff_publish_final_design'));assert.match(call.args[0],/^[a-f0-9]{64}$/);assert.notEqual(call.args[0],'a'.repeat(64));assert.ok(calls.some(c=>c.sql==='commit'));
});

test('S29 customer import requires product options and routes the validated action to its scoped RPC',async t=>{
 const calls=[];t.mock.method(Pool.prototype,'connect',async()=>({query:async(sql,args)=>{calls.push({sql,args});if(sql.includes('staff_customer_design_action'))return {rows:[{result:{design_id:'imported',source:'CustomerProvidedImport',review_state:'Draft'}}]};return {rows:[]};},release(){}}));
 const body={action:'import',lead_id:id(),product_version_id:id(),material_id:id(),print_method_id:id(),channel:'Zalo',asset_id:id(),side:'Front',x:0,y:0,width:10,height:10};
 const response=await designWorkspace(request(body));assert.equal(response.status,200);const call=calls.find(c=>c.sql.includes('staff_customer_design_action'));assert.ok(call);assert.match(call.args[0],/^[a-f0-9]{64}$/);assert.equal(call.args[1],'import');
 const invalid=await designWorkspace(request({...body,print_method_id:''}));assert.equal(invalid.status,422);assert.equal(calls.filter(c=>c.sql.includes('staff_customer_design_action')).length,1);
});

test('Cancel requests: pay and cancel in one step and positions are no longer part of publishing',async()=>{
 const {readFileSync}=await import('node:fs');
 const sql=['20261219090000_design_service_offline_and_order_files','20261219090100_cancellation_requests','20261220090000_cancel_pay_and_cancel'].map(f=>readFileSync(new URL(`../supabase/migrations/${f}.sql`,import.meta.url),'utf8')).join('\n');
 for(const fn of ['cancellation_view','cancellation_confirm','cancellation_staff_view','design_version_spec'])assert.ok(sql.includes(`function app_private.${fn}(`),fn);
 assert.ok(!sql.includes('p_width numeric,p_height numeric,\n  p_note'));
});

test('Every notification carries the code of its order or design request',async()=>{
 const {notificationReference}=await import('../packages/auth/src/notifications.ts');
 const id='1a2b3c4d-0000-4000-8000-000000000000';
 assert.equal(notificationReference(['orders',id],'WL-000123'),'WL-000123');
 assert.equal(notificationReference(['design-requests',id]),'YC-1A2B3C4D');
 assert.equal(notificationReference(null),null);
});
