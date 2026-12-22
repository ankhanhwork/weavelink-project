import {test} from "node:test";
import assert from "node:assert/strict";
import {batchAction} from "../packages/domain/production/batch-store.ts";

// MFG-10 FR-009 (US-5): Sales Admin sews a paid order in a batch's run, and takes it out before production.
const batch="00000000-0000-4000-8000-000000000031",paid="00000000-0000-4000-8000-000000000032",actor="00000000-0000-4000-8000-000000000033";
const day=n=>new Date(Date.now()+n*86400000).toISOString().slice(0,10);
function client({color="Black",quantity=20,added=null,insert=1,ready=60}={}){
 const calls=[];
 return {calls,async query(sql,args=[]){calls.push({sql,args});
  if(sql.includes("batch_settings"))return {rows:[{targets:[50,100,300],floor_percent:70,open_days:14,extension_workdays:5,signing_workdays:1,sample_response_workdays:1,max_sewing_days:3,min_orders:3,customer_share_pct:50,setup_cost_vnd:0,cutting_cost_vnd:0,coordination_cost_vnd:0,fabric_saving_pct:0}]};
  if(sql.includes("select b.batch_id,pv.unit_cost_vnd"))return {rows:[{batch_id:batch,unit_cost_vnd:0,target:50,status:"Confirmed",closes_on:day(-2),closed_on:day(-2),signing_deadline:day(-1),extended:false,fabric_color:"Black",product_id:"p",material_profile_id:"m",sku:"S",name:"Polo",material:"Cotton",daily:100,finishing:1}]};
  if(sql.includes("from app_private.batch_ship_together s join"))return {rows:added?[{batch_id:batch,order_id:paid,order_number:"SO-1",order_status:added,size_quantities:{M:quantity},deposit_at:new Date()}]:[]};
  if(sql.includes("where o.status='Confirmed' and not exists"))return {rows:added?[]:[{order_id:paid,order_number:"SO-1",size_quantities:{M:quantity},product_id:"p",material_profile_id:"m",color,deposit_at:new Date()}]};
  if(sql.includes("batch_progress"))return {rows:[{reserved:0,ready,signed:ready}]};
  if(sql.includes("ready_orders"))return {rows:[{ready_orders:3,signed_orders:3}]};
  if(sql.startsWith("insert into app_private.batch_ship_together"))return {rows:[],rowCount:insert};
  return {rows:[],rowCount:0};
 }};
}
const act=(c,action)=>batchAction(c,actor,batch,action,async()=>{throw new Error("No order may be cancelled");},paid);
const code=c=>e=>{assert.equal(e.status,409);assert.equal(e.code,c);return true;};

test("A paid order with the same garment, fabric and colour joins the run without changing the order",async()=>{
 const c=client();assert.deepEqual(await act(c,"add-order"),{batch_id:batch,order_id:paid});
 assert.deepEqual(c.calls.find(x=>x.sql.startsWith("insert into app_private.batch_ship_together")).args,[batch,paid,actor]);
 assert.ok(!c.calls.some(x=>/update app_private\.(orders|batch_registrations|order_contracts)/.test(x.sql)),"price, contract and due date stay as they were");
 assert.match(c.calls[0].sql,/for update/);
});
test("Another colour, too many garments, or one more sewing day for the signed members is refused",async()=>{
 await assert.rejects(act(client({color:"White"}),"add-order"),code("ORDER_DOES_NOT_FIT"));
 await assert.rejects(act(client({quantity:5000}),"add-order"),code("ORDER_DOES_NOT_FIT"));
 await assert.rejects(act(client({ready:100}),"add-order"),code("ORDER_DOES_NOT_FIT"));
});
test("An order somebody else added a moment earlier is not added twice",async()=>{
 await assert.rejects(act(client({insert:0}),"add-order"),code("ORDER_ALREADY_ADDED"));
});
test("An added order leaves the run only before its production starts",async()=>{
 const c=client({added:"Confirmed"});assert.deepEqual(await act(c,"remove-order"),{batch_id:batch,order_id:paid});
 assert.ok(c.calls.some(x=>x.sql.includes("set removed_at=now()")&&x.args[1]===paid));
 await assert.rejects(act(client({added:"InProduction"}),"remove-order"),code("ORDER_NOT_REMOVABLE"));
});
