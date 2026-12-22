import "server-only";
import {withAuthConnection} from "@weavelink/auth/catalog-db";
import {tokenHash} from "@weavelink/auth/security";
// The budget/lease tables are keyed by endpoint hash, so each AI endpoint keeps its own allowance.
export async function reserveAiCall(endpoint:string,raw=process.env.MFG04_AI_REQUEST_BUDGET??"0",leaseSeconds=20,maxConcurrent=2,busyRetries=0):Promise<string|null> {
  if(!/^[1-9][0-9]*$/.test(raw)||Number(raw)>1000)return null;
  const budget=Number(raw),hash=tokenHash(endpoint),id=crypto.randomUUID();
  const reserved=await withAuthConnection(async client=>{
    await client.query("insert into app_private.catalog_ai_budgets(endpoint_hash) values($1) on conflict do nothing",[hash]);
    const {rows}=await client.query("select used from app_private.catalog_ai_budgets where endpoint_hash=$1 for update",[hash]);
    await client.query("delete from app_private.catalog_ai_leases where expires_at<=now()");
    const active=await client.query("select count(*)::integer as n from app_private.catalog_ai_leases where endpoint_hash=$1",[hash]);
    if(rows[0].used>=budget)return null;
    if(active.rows[0].n>=maxConcurrent)return "busy";
    await client.query("update app_private.catalog_ai_budgets set used=used+1 where endpoint_hash=$1",[hash]);
    await client.query("insert into app_private.catalog_ai_leases(request_id,endpoint_hash,expires_at) values($1,$2,now()+make_interval(secs=>$3))",[id,hash,leaseSeconds]);
    return id;
  });
  if(reserved!=="busy")return reserved;
  // BUG-47: a short overlap (such as the follow-up suggestions of the previous answer) is not a used-up allowance.
  if(busyRetries<1)return null;
  await new Promise(resolve=>setTimeout(resolve,500));
  return reserveAiCall(endpoint,raw,leaseSeconds,maxConcurrent,busyRetries-1);
}
export async function releaseAiCall(id:string) {
  await withAuthConnection(client=>client.query("delete from app_private.catalog_ai_leases where request_id=$1",[id]));
}
