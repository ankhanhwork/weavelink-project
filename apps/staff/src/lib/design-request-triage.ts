import "server-only";
import {headers} from "@weavelink/auth/server";
import {authorized,errorResponse} from "./product-admin.ts";
import {ProductError,uuid} from "./product-input.ts";
import {assessmentInput} from "../../../../packages/domain/design/assessment.ts";
import {sameOrigin} from "@weavelink/auth/security";
import {originFor,readBody} from "@weavelink/auth/server";
export async function triageRequests(request:Request){
  try{
    const p=new URL(request.url).searchParams,page=Number(p.get("page")??1),id=p.get("request_id");
    if([...p.keys()].some(k=>!["page","request_id"].includes(k)||p.getAll(k).length!==1)||!Number.isInteger(page)||page<1||page>10000||(id&&!uuid.test(id)))throw new ProductError(422,"INVALID_FILTER","Choose a valid request or page.");
    return await authorized(request,async(client,actor)=>{
      await client.query("reset role");await client.query("set local role weavelink_design_admin");await client.query("select set_config('app.design_admin',$1,true)",[actor]);
      const total=(await client.query("select count(*)::integer as total from app_private.design_requests where ($1::uuid is null or design_request_id=$1)",[id])).rows[0].total;
      const requests=(await client.query(`select design_request_id as request_id,product_id,requirements,requested_deadline::text,state,version,created_at,
        (select count(*)::integer from app_private.notifications n where n.recipient_user_id=$1 and n.target_route='/admin/design-requests?request_id='||r.design_request_id::text) as committed_notices
        from app_private.design_requests r where ($2::uuid is null or design_request_id=$2) order by created_at desc,design_request_id limit 12 offset $3`,[actor,id,(page-1)*12])).rows;
      const suggested=(await client.query("select app_private.suggested_design_fee() fee")).rows[0]?.fee;
      return Response.json({requests,total,page,page_size:12,suggested_fee_vnd:suggested==null?null:Number(suggested)},{headers});
    });
  }catch(error){return errorResponse(error);}
}
export async function assessDesignRequest(request:Request){
 try{
  if(!sameOrigin(request.headers.get("origin"),originFor("Staff")))throw new ProductError(403,"ORIGIN_DENIED","This request is not allowed.");
  const b=assessmentInput(await readBody(request,4096)),id=request.headers.get("x-design-request-id"),key=request.headers.get("idempotency-key");
  if(!id||!uuid.test(id)||!key||!uuid.test(key))throw new ProductError(422,"INVALID_INPUT","Supply request and idempotency UUIDs.");
  return await authorized(request,async(client,actor)=>{
   await client.query("reset role");await client.query("set local role weavelink_design_admin");await client.query("select set_config('app.design_admin',$1,true)",[actor]);
   await client.query("select pg_advisory_xact_lock(hashtextextended($1,0))",[actor+key]);
   const payload=JSON.stringify({id,b}),prior=(await client.query("select payload=$2::jsonb as same,result from app_private.design_mutations where actor_id=$1 and key=$3",[actor,payload,key])).rows[0];
   if(prior){if(!prior.same)throw new ProductError(409,"KEY_CONFLICT","Retry key was used with different input.");return Response.json(prior.result,{headers});}
   const row=(await client.query("select * from app_private.design_requests where design_request_id=$1 for update",[id])).rows[0];
   if(!row)throw new ProductError(404,"NOT_FOUND","Request not found.");
   if(row.version!==b.expected_version)throw new ProductError(409,"VERSION_CONFLICT","Reload the current request.");
   if(b.action==="review"){
    if(row.state!=="Submitted")throw new ProductError(409,"REQUEST_CONFLICT","Only a submitted request can enter review.");
    await client.query("update app_private.design_requests set state='UnderReview',version=version+1,updated_at=now() where design_request_id=$1",[id]);
   }else if(b.action==="reject"){
    if(!["Submitted","UnderReview","FeeProposed"].includes(row.state))throw new ProductError(409,"REQUEST_CONFLICT","This request cannot be rejected now.");
    await client.query("update app_private.design_requests set state='Rejected',rejection_reason=$2,version=version+1,updated_at=now() where design_request_id=$1",[id,b.rejection_reason]);
   }else{
    if(row.state!=="UnderReview")throw new ProductError(409,"REQUEST_CONFLICT","Start review before assessment.");
    const owner=(await client.query("select s.staff_account_id from app_private.sales_consultations c join app_private.staff_accounts s on s.staff_account_id=c.owner_staff_id where c.customer_id=$1 and c.customer_model is not null and c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST') and s.status='Active'",[row.customer_id])).rows[0];
    const state=b.complexity==="Simple"?(owner?"Assigned":"Approved"):"FeeProposed";
    await client.query("update app_private.design_requests set state=$2,complexity=$3,rationale=$4,fee_vnd=$5,proposal_version=coalesce(proposal_version,0)+1,assignee_staff_id=case when $2='Assigned' then $6::uuid else null end,version=version+1,updated_at=now() where design_request_id=$1",[id,state,b.complexity,b.rationale,b.fee_vnd,owner?.staff_account_id??null]);
   }
   const eventType=b.action==="reject"?"DesignRequestRejected":b.action==="review"?"DesignRequestReviewStarted":"DesignRequestAssessed";
   const event=(await client.query("insert into app_private.outbox_events(source_module,source_entity_type,source_entity_id,event_type,payload_json) values('MFG-05','DesignRequest',$1,$2,jsonb_build_object('request_id',$1::uuid)) returning outbox_event_id",[id,eventType])).rows[0];
   await client.query("insert into app_private.notifications(recipient_user_id,source_event_id,type,title,body,target_route) select customer_id,$1,$2,$3,$4,'/design-requests/'||$5::text from app_private.design_requests where design_request_id=$5::uuid",[event.outbox_event_id,eventType,eventType==="DesignRequestRejected"?"Design request update":"Design request review","Your design request status has been updated.",id]);
   const result=(await client.query("select design_request_id as request_id,state,version,complexity,fee_vnd::text,proposal_version from app_private.design_requests where design_request_id=$1",[id])).rows[0];
   await client.query("insert into app_private.design_mutations(actor_id,key,payload,result) values($1,$2,$3,$4)",[actor,key,payload,JSON.stringify(result)]);
   return Response.json(result,{headers});
  });
 }catch(e){if(e instanceof ProductError)return errorResponse(e);const x=e as {status?:number;code?:string;message?:string};if(x.status&&x.code)return errorResponse(new ProductError(x.status,x.code,x.message??"Invalid assessment."));if(["40001","40P01"].includes(x.code??""))return errorResponse(new ProductError(409,"VERSION_CONFLICT","Reload the current request."));if(x.code==="23514")return errorResponse(new ProductError(409,"REQUEST_CONFLICT","The request changed or cannot be assessed."));return errorResponse(e);}
}
