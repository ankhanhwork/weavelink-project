import "server-only";
import type {PoolClient} from "pg";
import {fitsOpenRun,flexibleEligible,flexibleIncentiveVnd,POLICY_VERSION} from "./planning.ts";

// MFG-10 BR-004: server-derived flexible eligibility for one owned quote (S31 FR-001); the client never decides it.
export async function flexibleOffer(client:PoolClient,quote:{product_version_id:string;design_version_id:string;merchandise_subtotal_vnd:number|string;request_json:Record<string,unknown>}){
 const quantity=Object.values((quote.request_json.size_quantities??{}) as Record<string,unknown>).reduce((n:number,q)=>n+Number(q||0),0);
 const row=(await client.query(`select pv.merge_enabled,pv.small_order_max_quantity,pv.min_order_quantity,c.daily_output_capacity,c.capacity_profile_id,coalesce((to_jsonb(c)->>'finishing_workdays')::int,0) finishing_workdays
  from app_private.design_versions v join app_private.product_versions pv on pv.product_version_id=$1
  left join app_private.product_materials m on m.product_version_id=pv.product_version_id and m.material_label_snapshot=v.configuration_json->>'material'
  left join app_private.production_capacity_profiles c on c.active and c.production_type_key=pv.production_type_key and c.material_profile_id=m.material_profile_id
  where v.design_version_id=$2`,[quote.product_version_id,quote.design_version_id])).rows[0];
 // US-1.2: a small order that fits an existing ScheduledOpen run joins it at standard terms, so flexibility is not offered.
 const runs=row?.capacity_profile_id?(await client.query("select batch_id,status,start_date::text start,total_quantity,min_due::text from app_private.open_run_ledger($1)",[row.capacity_profile_id])).rows.map(r=>({batch_id:r.batch_id,status:r.status,start:r.start,quantity:Number(r.total_quantity),min_due:r.min_due})):[];
 const eligible=!!row&&flexibleEligible({merge_enabled:row.merge_enabled===true,min_order_quantity:Number(row.min_order_quantity),small_order_max_quantity:row.small_order_max_quantity===null?null:Number(row.small_order_max_quantity),quantity,
  daily_output_capacity:row.daily_output_capacity===null?null:Number(row.daily_output_capacity),
  fitting_open_run:!!row?.daily_output_capacity&&quantity>0&&fitsOpenRun(Number(row.daily_output_capacity),runs,quantity,undefined,Number(row.finishing_workdays??0))});
 return {eligible,policy_version:POLICY_VERSION,incentive_vnd:eligible?flexibleIncentiveVnd(Number(quote.merchandise_subtotal_vnd)):0,quantity};
}
