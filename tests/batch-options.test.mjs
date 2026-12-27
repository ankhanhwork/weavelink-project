import {test} from "node:test";
import assert from "node:assert/strict";
import {batchOptions} from "../packages/domain/production/batch-store.ts";
import {earliestNeededBy} from "../packages/domain/production/batch.ts";

// S31: every open batch is listed without a needed-by date, and each target can still start a new batch.
test("Batch options list all open batches without a date and filter them by delivery with one",async t=>{
 t.mock.timers.enable({apis:["Date"],now:new Date("2026-12-22T03:00:00Z")});
 const open={50:[{batch_id:"early",closes_on:"2026-12-24"},{batch_id:"late",closes_on:"2027-02-01"}]};
 const client={async query(sql,args=[]){
  if(sql.includes("batch_settings"))return {rows:[{targets:[50],floor_percent:70,open_days:7,extension_workdays:5,signing_workdays:1,sample_response_workdays:1,max_sewing_days:5,min_orders:3,customer_share_pct:60,setup_cost_vnd:0,cutting_cost_vnd:0,coordination_cost_vnd:0,fabric_saving_pct:0}]};
  if(sql.startsWith("select batch_id,closes_on::text from"))return {rows:open[args[3]]??[]};
  if(sql.includes("batch_progress"))return {rows:[{reserved:0,ready:10,signed:0,earliest_needed_by:null}]};
  if(sql.includes("ready_orders"))return {rows:[{ready_orders:1,signed_orders:0}]};
  return {rows:[]};
 }};
 const list=async by=>(await batchOptions(client,{product_id:"p",material_profile_id:"m",fabric_color:"Black"},{capacity_profile_id:"c",daily:100,finishing:1},20,by)).map(o=>o.batch_id??"new");
 assert.deepEqual(await list(null),["early","late","new"]);
 assert.deepEqual(await list("2027-01-15"),["early","new"]);
 assert.deepEqual(await list("2026-12-23"),[]);
});

test("The earliest needed-by date is 8 days ahead, or 12 with a sample",()=>{
 assert.equal(earliestNeededBy(false,"2026-12-27"),"2027-01-04");
 assert.equal(earliestNeededBy(true,"2026-12-27"),"2027-01-08");
});
