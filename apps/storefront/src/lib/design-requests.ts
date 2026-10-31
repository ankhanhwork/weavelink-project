import "server-only";
import {randomUUID} from "node:crypto";
import type {PoolClient} from "pg";
import {headers} from "@weavelink/auth/server";
import {DesignError,object,uuid} from "../../../../packages/domain/design/model.ts";
import {canCancelRequest,requestInput} from "../../../../packages/domain/design/request.ts";
import {designBody,designFailure,designOrigin,designOwner,designRules} from "./design-server.ts";
import {registerUploads} from "./design-upload.ts";

async function replay(client:PoolClient,actor:string,key:string|null,payload:unknown){
  if(!key||!uuid.test(key))throw new DesignError(422,"INVALID_KEY","Supply a UUID Idempotency-Key.");
  await client.query("select pg_advisory_xact_lock(hashtextextended($1,0))",[`${actor}:${key}`]);
  const row=(await client.query("select payload=$2::jsonb as same,result from app_private.design_mutations where actor_id=$1 and key=$3",[actor,JSON.stringify(payload),key])).rows[0];
  if(row&&!row.same)throw new DesignError(409,"KEY_CONFLICT","This retry key was used with different content.");
  return row?.result;
}
async function remember(client:PoolClient,actor:string,key:string,payload:unknown,result:unknown){await client.query("insert into app_private.design_mutations(actor_id,key,payload,result) values($1,$2,$3,$4)",[actor,key,JSON.stringify(payload),JSON.stringify(result)]);}
async function notify(client:PoolClient,id:string,cancelled:boolean){
  const type=cancelled?"DesignRequestCancelled":"DesignRequestSubmitted";
  const event=(await client.query("insert into app_private.outbox_events(source_module,source_entity_type,source_entity_id,event_type,payload_json) values('MFG-05','DesignRequest',$1,$2,jsonb_build_object('request_id',$1::uuid)) returning outbox_event_id",[id,type])).rows[0];
  await client.query(`insert into app_private.notifications(recipient_user_id,source_event_id,type,title,body,target_route)
    select user_id,$1,$2,$3,$4,$5 from app_private.staff_accounts where role='SalesAdmin' and status='Active'`,[event.outbox_event_id,type,cancelled?"Design request cancelled":"Design request submitted",cancelled?"The Customer cancelled an unassigned request.":"A Customer request awaits classified lead triage. No fee or assignment has been created.",`/admin/design-requests?request_id=${id}`]);
}
export async function submitRequest(request:Request){
  try{
    designOrigin(request);
    return await designOwner(request,async(client,actor)=>{
      const body=await designBody(request),payload={action:"submit-design-request",body},key=request.headers.get("Idempotency-Key");
      const previous=await replay(client,actor,key,payload);if(previous)return Response.json(previous,{headers});
      const today=(await client.query("select to_char(now() at time zone 'Asia/Ho_Chi_Minh','YYYY-MM-DD') as today")).rows[0].today;
      const input=requestInput(body,today),rules=await designRules(client,input.product_id);
      await registerUploads(client,actor,input.upload_tickets,input.attachment_ids);
      for(const id of input.attachment_ids){
        const asset=(await client.query("select asset_id from app_private.assets where asset_id=$1 and owner_user_id=$2 and ownership='User' and scan_status='Safe' and mime_type in ('PNG','JPEG','WebP') and size_bytes between 1 and 10485760",[id,actor])).rows[0];
        if(!asset)throw new DesignError(422,"INVALID_ATTACHMENT","Reference images must be owned and checked PNG/JPEG/WebP up to 10 MiB.");
      }
      const id=randomUUID();
      await client.query("insert into app_private.design_requests(design_request_id,customer_id,product_id,product_version_id,requirements,requested_deadline) values($1,$2,$3,$4,$5,$6)",[id,actor,input.product_id,rules.product_version_id,input.requirements,input.requested_deadline]);
      for(const [order,asset] of input.attachment_ids.entries())await client.query("insert into app_private.design_request_assets(design_request_id,asset_id,display_order) values($1,$2,$3)",[id,asset,order]);
      await notify(client,id,false);
      const result={request_id:id,state:"Submitted",version:1,fee_vnd:null,target_route:`/design-requests/${id}`};
      await remember(client,actor,key!,payload,result);
      return Response.json(result,{headers});
    });
  }catch(error){return designFailure(error);}
}
export async function readRequest(request:Request,id:string){
  try{
    if(!uuid.test(id))throw new DesignError(404,"NOT_FOUND","Request not found.");
    return await designOwner(request,async(client,actor)=>{
      const row=(await client.query(`select r.design_request_id as request_id,r.product_id,p.name,r.requirements,r.requested_deadline::text,r.committed_due_at,
        r.complexity,r.rationale,r.rejection_reason,r.fee_vnd::text,r.proposal_version,r.accepted_fee_version,r.accepted_fee_vnd::text,
        r.state,r.version,r.created_at,r.assignee_staff_id is not null as assigned
        from app_private.design_requests r join app_private.product_versions p using(product_version_id) where r.design_request_id=$1 and r.customer_id=$2`,[id,actor])).rows[0];
      if(!row)throw new DesignError(404,"NOT_FOUND","Request not found.");
      const assets=(await client.query("select asset_id from app_private.design_request_assets where design_request_id=$1 order by display_order",[id])).rows;
      return Response.json({request:{...row,attachment_ids:assets.map(a=>a.asset_id),can_cancel:canCancelRequest(row.state,row.assigned?"assigned":null)}},{headers});
    });
  }catch(error){return designFailure(error);}
}
export async function listRequests(request:Request){
  try{
    const p=new URL(request.url).searchParams,page=Number(p.get("page")??1),product=p.get("product_id"),state=p.get("status");
    if([...p.keys()].some(k=>!["tab","page","product_id","status"].includes(k)||p.getAll(k).length!==1)||p.get("tab")!=="requested"||!Number.isInteger(page)||page<1||page>10000||(product&&!uuid.test(product))||(state&&!["Submitted","UnderReview","FeeProposed","Approved","Assigned","InProgress","Delivered","Cancelled","Rejected"].includes(state)))throw new DesignError(422,"INVALID_FILTER","Choose a valid request filter.");
    return await designOwner(request,async(client,actor)=>{
      const args=[actor,product,state];
      const total=(await client.query("select count(*)::integer as total from app_private.design_requests r where customer_id=$1 and ($2::uuid is null or product_id=$2) and ($3::text is null or state=$3)",args)).rows[0].total;
      const requests=(await client.query(`select r.design_request_id as request_id,r.product_id,p.name,r.state,r.version,r.created_at
        from app_private.design_requests r join app_private.product_versions p using(product_version_id)
        where r.customer_id=$1 and ($2::uuid is null or r.product_id=$2) and ($3::text is null or r.state=$3)
        order by r.created_at desc,r.design_request_id limit 12 offset $4`,[...args,(page-1)*12])).rows;
      const products=(await client.query(`select distinct on(r.product_id) r.product_id,p.name from app_private.design_requests r join app_private.product_versions p using(product_version_id) where r.customer_id=$1 order by r.product_id,r.created_at desc`,[actor])).rows;
      return Response.json({requests,products,total,page,page_size:12},{headers});
    });
  }catch(error){return designFailure(error);}
}
export async function cancelRequest(request:Request,id:string){
  try{
    designOrigin(request);
    if(!uuid.test(id))throw new DesignError(404,"NOT_FOUND","Request not found.");
    return await designOwner(request,async(client,actor)=>{
      const body=object(await designBody(request),["expected_version"]),key=request.headers.get("Idempotency-Key"),payload={action:"cancel-design-request",id,body};
      if(!Number.isSafeInteger(body.expected_version)||Number(body.expected_version)<1)throw new DesignError(422,"INVALID_VERSION","Supply the current request version.");
      const previous=await replay(client,actor,key,payload);if(previous)return Response.json(previous,{headers});
      const row=(await client.query("select state,version,assignee_staff_id from app_private.design_requests where design_request_id=$1 and customer_id=$2 for update",[id,actor])).rows[0];
      if(!row)throw new DesignError(404,"NOT_FOUND","Request not found.");
      if(row.state!=="Cancelled"){
        if(row.version!==body.expected_version||!canCancelRequest(row.state,row.assignee_staff_id))throw new DesignError(409,"REQUEST_CONFLICT","Request changed or is already assigned. Reload its current state.");
        await client.query("update app_private.design_requests set state='Cancelled',version=version+1,updated_at=now() where design_request_id=$1",[id]);
        await notify(client,id,true);
      }
      const result={request_id:id,state:"Cancelled",version:row.state==="Cancelled"?row.version:row.version+1};
      await remember(client,actor,key!,payload,result);return Response.json(result,{headers});
    });
  }catch(error){return designFailure(error);}
}
