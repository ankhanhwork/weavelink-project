import "server-only";
import {randomUUID} from "node:crypto";
import type {PoolClient} from "pg";
import {headers} from "@weavelink/auth/server";
import {readStorageImage} from "@weavelink/auth/storage";
import {readSessionToken,tokenHash} from "@weavelink/auth/security";
import {DesignError,object,uuid} from "../../../../packages/domain/design/model.ts";
import {canCancelRequest,requestInput,requestStates} from "../../../../packages/domain/design/request.ts";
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
async function notify(client:PoolClient,id:string,cancelled:boolean,eventType=cancelled?"DesignRequestCancelled":"DesignRequestSubmitted"){
  const type=eventType;
  const event=(await client.query("insert into app_private.outbox_events(source_module,source_entity_type,source_entity_id,event_type,payload_json) values('MFG-05','DesignRequest',$1,$2,jsonb_build_object('request_id',$1::uuid)) returning outbox_event_id",[id,type])).rows[0];
  await client.query(`insert into app_private.notifications(recipient_user_id,source_event_id,type,title,body,target_route)
    select user_id,$1,$2,$3,$4,$5 from app_private.staff_accounts where role='SalesAdmin' and status='Active'`,[event.outbox_event_id,type,...(type==="DesignFeeAccepted"?["Design fee accepted","The Customer accepted the design fee. Work on the design can start."]:cancelled?["Design request cancelled","The Customer cancelled an unassigned request."]:["Design request submitted","A Customer request awaits classified lead triage. No fee or assignment has been created."]),`/admin/design-requests?request_id=${id}`]);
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
      await client.query("insert into app_private.design_requests(design_request_id,customer_id,product_id,product_version_id,requirements,requested_deadline,buyer_type,estimated_quantity,contact_phone,company_name) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)",[id,actor,input.product_id,rules.product_version_id,input.requirements,input.requested_deadline,input.buyer_type,input.estimated_quantity,input.contact_phone,input.company_name]);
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
      const shared_versions=(await client.query(`select d.design_id,d.shared_version=v.version as is_current,app_private.orderable_product_version(v.design_version_id) is not null as orderable,v.design_version_id,v.version,v.source,v.review_state,v.change_note,v.created_at,
        jsonb_build_object('material',v.configuration_json->>'material','color',v.configuration_json->>'color','print_method',(select m.name from app_private.print_methods m where m.print_method_id::text=v.configuration_json->>'print_method')) as configuration,
        coalesce((select jsonb_build_array(jsonb_build_object('asset_id',m.asset_id,'side','Mockup')) from app_private.design_version_mockups m where m.design_version_id=v.design_version_id),(select jsonb_agg(jsonb_build_object('asset_id',pl.asset_id,'side',pl.side) order by pl.placement_id) from app_private.design_placements pl where pl.design_version_id=v.design_version_id),'[]') as assets,
        (select to_jsonb(f) from app_private.design_feedback f where f.design_version_id=v.design_version_id) as feedback,
        (select to_jsonb(a) from app_private.customer_approvals a where a.design_version_id=v.design_version_id) as approval,
        coalesce((select jsonb_agg(to_jsonb(s) order by s.created_at) from app_private.staff_replies s where s.design_version_id=v.design_version_id),'[]') as replies
        from app_private.designs d join app_private.design_versions v on v.design_id=d.design_id
        where d.source_design_request_id=$1 and d.customer_id=$2 and v.source in ('DonyDesign','DonyTechnicalAdjustment') and v.review_state in ('SharedForReview','Approved','Superseded')
        order by v.created_at desc,v.design_version_id`,[id,actor])).rows;
      return Response.json({request:{...row,attachment_ids:assets.map(a=>a.asset_id),shared_versions,can_cancel:canCancelRequest(row.state,row.assigned?"assigned":null)}},{headers});
    });
  }catch(error){return designFailure(error);}
}
export async function readSharedDesignImage(request:Request,id:string,versionId:string,assetId:string){
 try{
  if(![id,versionId,assetId].every(uuid.test.bind(uuid)))throw new DesignError(404,"NOT_FOUND","Image not found.");
  return await designOwner(request,async(client,actor)=>{
   const row=(await client.query(`select a.storage_key,a.size_bytes,a.mime_type from app_private.designs d join app_private.design_versions v on v.design_id=d.design_id join app_private.assets a on a.asset_id=$4 where d.source_design_request_id=$1 and d.customer_id=$2 and v.design_version_id=$3 and (exists(select 1 from app_private.design_placements pl where pl.design_version_id=v.design_version_id and pl.asset_id=$4) or exists(select 1 from app_private.design_version_mockups m where m.design_version_id=v.design_version_id and m.asset_id=$4)) and v.source in ('DonyDesign','DonyTechnicalAdjustment') and v.review_state in ('SharedForReview','Approved','Superseded')`,[id,actor,versionId,assetId])).rows[0];
   if(!row)throw new DesignError(404,"NOT_FOUND","Image not found.");const data=await readStorageImage(row.storage_key);if(data.length!==Number(row.size_bytes))throw new Error("Stored image mismatch");const mime=({PNG:"image/png",JPEG:"image/jpeg",WebP:"image/webp"} as Record<string,string>)[row.mime_type];if(!mime)throw new DesignError(404,"NOT_FOUND","Image not found.");return new Response(new Uint8Array(data),{headers:{...headers,"Content-Type":mime,"X-Content-Type-Options":"nosniff","Cache-Control":"private, no-store"}});
  });
 }catch(error){return designFailure(error);}
}

export async function reviewSharedDesign(request:Request,id:string){
  try{
    designOrigin(request);
    if(!uuid.test(id))throw new DesignError(404,"NOT_FOUND","Design not found.");
    const token=readSessionToken(request.headers.get("cookie"),"Customer");
    return await designOwner(request,async(client,actor)=>{
      const b=object(await designBody(request),["action","expected_version","feedback","attachment_ids","upload_tickets"]),key=request.headers.get("Idempotency-Key");
      if(!token||!key||!uuid.test(key)||!Number.isSafeInteger(b.expected_version)||Number(b.expected_version)<1||!(b.action==="approve"||b.action==="revision"))throw new DesignError(422,"INVALID_INPUT","Supply the current version, review action and idempotency key.");
      let feedback:Record<string,unknown>={};
      if(b.action==="revision"){
        feedback=object(b.feedback,["change_request_text","preferred_colour","additional_notes"]);
        if(typeof feedback.change_request_text!=="string"||feedback.change_request_text.trim().length<10||feedback.change_request_text.trim().length>500||[feedback.preferred_colour,feedback.additional_notes].some(x=>x!==undefined&&(typeof x!=="string"||x.length>500)))throw new DesignError(422,"INVALID_FEEDBACK","Describe the requested changes in 10–500 characters.");
        feedback={change_request_text:(feedback.change_request_text as string).trim(),preferred_colour:typeof feedback.preferred_colour==="string"?feedback.preferred_colour.trim():"",additional_notes:typeof feedback.additional_notes==="string"?feedback.additional_notes.trim():""};
      }else if(b.feedback!==undefined&&Object.keys(object(b.feedback,[])).length)throw new DesignError(422,"INVALID_INPUT","Approval does not accept feedback fields.");
      // S26 #6: 0-3 scanned images with a revision request (stored on the feedback row in this same transaction).
      const attachments=b.attachment_ids===undefined?[]:b.attachment_ids;
      if(!Array.isArray(attachments)||attachments.length>3||attachments.some(x=>typeof x!=="string"||!uuid.test(x))||new Set(attachments).size!==attachments.length||(attachments.length>0&&b.action!=="revision"))throw new DesignError(422,"INVALID_ATTACHMENTS","Attach up to three PNG, JPEG or WebP images to a revision request.");
      if(attachments.length)await registerUploads(client,actor,b.upload_tickets,attachments as string[]);
      try{
        const design=(await client.query("select d.design_id from app_private.designs d where (d.source_design_request_id=$1 or d.design_id=$1) and d.customer_id=$2 and d.shared_version is not null",[id,actor])).rows[0];
        if(!design)throw new DesignError(404,"NOT_FOUND","Design not found.");
        const result=await client.query("select app_private.review_shared_design($1,$2,$3,$4,$5::jsonb,$6::uuid) as result",[tokenHash(token),design.design_id,b.expected_version,b.action,JSON.stringify(feedback),key]);
        // Only the feedback recorded in this transaction takes attachments; an idempotent replay leaves the stored ones.
        if(attachments.length)await client.query("update app_private.design_feedback f set attachment_ids=$1::uuid[] from app_private.design_versions v where v.design_version_id=f.design_version_id and v.design_id=$2 and f.author_user_id=$3 and f.created_at=now()",[attachments,design.design_id,actor]);
        return Response.json(result.rows[0].result,{headers});
      }catch(e){const code=(e as {code?:string}).code;if(code==="28000")throw new DesignError(401,"AUTHENTICATION_REQUIRED","Please sign in again.");if(code==="P0002")throw new DesignError(404,"NOT_FOUND","Design not found.");if(code==="40001"||code==="23505")throw new DesignError(409,"REVIEW_CONFLICT","This version was already decided or has changed. Reload the request.");if(code==="22023")throw new DesignError(422,"INVALID_INPUT","Review details are invalid.");throw e;}
    });
  }catch(error){return designFailure(error);}
}
export async function listRequests(request:Request){
  try{
    const p=new URL(request.url).searchParams,page=Number(p.get("page")??1),product=p.get("product_id"),state=p.get("status");
    if([...p.keys()].some(k=>!["tab","page","product_id","status"].includes(k)||p.getAll(k).length!==1)||p.get("tab")!=="requested"||!Number.isInteger(page)||page<1||page>10000||(product&&!uuid.test(product))||(state&&!requestStates.includes(state)))throw new DesignError(422,"INVALID_FILTER","Choose a valid request filter.");
    return await designOwner(request,async(client,actor)=>{
      const args=[actor,product,state];
      const total=(await client.query("select count(*)::integer as total from app_private.design_requests r where customer_id=$1 and ($2::uuid is null or product_id=$2) and ($3::text is null or state=$3)",args)).rows[0].total;
      const requests=(await client.query(`select r.design_request_id as request_id,r.product_id,p.name,r.state,r.version,r.created_at,
        (select jsonb_build_object('version_id',v.design_version_id,'version',v.version,'asset_id',coalesce((select m.asset_id from app_private.design_version_mockups m where m.design_version_id=v.design_version_id),(select pl.asset_id from app_private.design_placements pl where pl.design_version_id=v.design_version_id order by pl.placement_id limit 1)))
          from app_private.designs d join app_private.design_versions v on v.design_id=d.design_id
          where d.source_design_request_id=r.design_request_id and d.customer_id=r.customer_id and v.source in ('DonyDesign','DonyTechnicalAdjustment') and v.review_state in ('SharedForReview','Approved','Superseded')
          order by v.created_at desc,v.design_version_id limit 1) as cover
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

export async function acceptDesignFee(request:Request,id:string){
  try{
    designOrigin(request);
    if(!uuid.test(id))throw new DesignError(404,"NOT_FOUND","Request not found.");
    return await designOwner(request,async(client,actor)=>{
      const body=object(await designBody(request),["expected_version"]),key=request.headers.get("Idempotency-Key"),payload={action:"accept-design-fee",id,body};
      if(!Number.isSafeInteger(body.expected_version)||Number(body.expected_version)<1)throw new DesignError(422,"INVALID_VERSION","Supply the current request version.");
      const previous=await replay(client,actor,key,payload);if(previous)return Response.json(previous,{headers});
      const row=(await client.query("select state,version,complexity,fee_vnd,proposal_version,accepted_fee_version,assignee_staff_id,customer_id from app_private.design_requests where design_request_id=$1 and customer_id=$2 for update",[id,actor])).rows[0];
      if(!row)throw new DesignError(404,"NOT_FOUND","Request not found.");
      if(row.version!==body.expected_version||row.state!=="FeeProposed"||row.complexity!=="Complex"||row.accepted_fee_version!==null||!row.proposal_version||!Number.isSafeInteger(Number(row.fee_vnd))||Number(row.fee_vnd)<1)throw new DesignError(409,"REQUEST_CONFLICT","The current fee proposal is unavailable. Reload the request.");
      const owner=(await client.query("select s.staff_account_id from app_private.sales_consultations c join app_private.staff_accounts s on s.staff_account_id=c.owner_staff_id where c.customer_id=$1 and c.customer_model is not null and c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST') and s.status='Active'",[actor])).rows[0];
      const result=owner
        ?(await client.query("update app_private.design_requests set accepted_fee_version=proposal_version,accepted_fee_vnd=fee_vnd,accepted_by_user_id=$3,accepted_at=now(),assignee_staff_id=$2,state='Assigned',version=version+1,updated_at=now() where design_request_id=$1 returning design_request_id as request_id,state,version,accepted_fee_version,accepted_fee_vnd::text",[id,owner.staff_account_id,actor])).rows[0]
        :(await client.query("update app_private.design_requests set accepted_fee_version=proposal_version,accepted_fee_vnd=fee_vnd,accepted_by_user_id=$2,accepted_at=now(),state='Approved',version=version+1,updated_at=now() where design_request_id=$1 returning design_request_id as request_id,state,version,accepted_fee_version,accepted_fee_vnd::text",[id,actor])).rows[0];
      await notify(client,id,false,"DesignFeeAccepted");
      await remember(client,actor,key!,payload,result);return Response.json(result,{headers});
    });
  }catch(error){return designFailure(error);}
}
