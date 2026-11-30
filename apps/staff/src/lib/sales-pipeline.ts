import "server-only";
import {withAuthConnection} from "@weavelink/auth/catalog-db";
import {readSessionToken,tokenHash,sameOrigin} from "@weavelink/auth/security";
import {headers,originFor,readBody,failure} from "@weavelink/auth/server";
import {uuid} from "./product-input.ts";

// S27 §4 "Move rejected": the server gate names what is missing; the board shows this text and reloads.
const ruleMessages:Record<string,string>={
  INTERACTION_REQUIRED:"Log an interaction with the customer after the assignment before moving to Contacted.",
  QUALIFICATION_REQUIRED:"Fill requirement summary (10–200 characters), product interest, estimated quantity and requested deadline first.",
  DESIGN_SOURCE_REQUIRED:"Set the design source before moving to Design & Spec Alignment.",
  DESIGN_NOT_READY:"Design readiness must be Ready for quotation before Proposal / Quotation.",
  INVALID_STAGE_MOVE:"Leads cannot be moved back or to that stage.",
  CLOSED_WON_AUTOMATIC:"Closed Won is set automatically when the deposit is confirmed.",
  LOST_REASON_REQUIRED:"Choose a lost reason; Other needs a note (up to 500 characters).",
  ACTIVE_ORDER:"This lead has an active order. Cancel or complete it before closing the lead as lost.",
  REOPEN_OWNER_REQUIRED:"Only a classified lead with an active Sales owner can be reopened.",
  OPEN_LEAD_EXISTS:"This customer already has an open lead.",
  LEAD_CLOSED:"Closed leads cannot be edited. Reopen the lead first.",
  INVALID_LEAD_FIELDS:"Check the lead fields: summary 10–200 characters, product up to 200, quantity at least 1.",
  ASSIGNMENT_BLOCKED:"Classify the lead before assigning it; closed leads cannot be assigned.",
  INVALID_SALES_OWNER:"Choose a different active Sales.",
  PIN_LIMIT:"At most 3 notes can be pinned.",
  REVIEW_CONFLICT:"This review was already decided, or a rejection needs a note (up to 1000 characters).",
  VERSION_CONFLICT:"This lead changed since you opened it. The board has been reloaded.",
  READY_STAGE:"Mark ready for quotation is available in Design & Spec Alignment or Proposal / Quotation.",
  NO_DESIGN_IN_SCOPE:"At least one linked design must be In scope.",
  DESIGN_NOT_ELIGIBLE:"Every In scope design needs a current version that is approved or confirmed and orderable on the current published product.",
  TECHNICAL_ADJUSTMENT_OPEN:"Clear the technical adjustment flag first.",
  CHECKLIST_INCOMPLETE:"Confirm every checklist item for this customer model.",
  INVALID_CHECKLIST:"Use only the checklist items for this customer model.",
  INVALID_TECHNICAL:"The technical adjustment reason is up to 500 characters.",
  DESIGN_SCOPE_CONFLICT:"This design scope already changed. The lead has been reloaded.",
};
export async function salesPipeline(request:Request){
  try{
    const token=readSessionToken(request.headers.get("cookie"),"Staff");
    if(!token)return failure(401,"AUTHENTICATION_REQUIRED","Please sign in.");
    let action="list",body:Record<string,unknown>={},key:string|null=null;
    const filters=new URL(request.url).searchParams;
    if(request.method==="GET"&&([...filters.keys()].some(k=>!["stage","model","q","page","page_size","owner","awaiting","due_missing"].includes(k)||filters.getAll(k).length!==1))){return failure(422,"INVALID_FILTER","Choose supported pipeline filters.");}
    if(request.method==="GET"){
      const stage=filters.get("stage"),model=filters.get("model"),search=filters.get("q"),page=Number(filters.get("page")??1),size=Number(filters.get("page_size")??20),owner=filters.get("owner");
      if(!Number.isInteger(page)||page<1||page>10000||!Number.isInteger(size)||size<1||size>100||(stage&&!['LEAD_IN','ASSIGNED','CONTACTED','QUALIFIED','DESIGN_CONSULTATION','PROPOSAL_QUOTATION','CLOSED_WON','CLOSED_LOST'].includes(stage))||(model&&!['BusinessBuyer','ResellerShop','Unclassified'].includes(model))||(search&&search.length>100)||(owner&&!uuid.test(owner))||["awaiting","due_missing"].some(k=>filters.has(k)&&filters.get(k)!=="1"))return failure(422,"INVALID_FILTER","Choose a supported stage, customer type, owner, search and page.");
    }
    if(request.method==="POST"){
      if(!sameOrigin(request.headers.get("origin"),originFor("Staff")))return failure(403,"ORIGIN_DENIED","This request is not allowed.");
      try{body=await readBody(request,4096);}catch{return failure(422,"INVALID_INPUT","Supply a JSON command.");}
      action=String(body.action);delete body.action;key=request.headers.get("idempotency-key");
      if(!key||!uuid.test(key))return failure(422,"INVALID_KEY","Supply a UUID idempotency key.");
      const fields:Record<string,string[]>={create:["customer_id"],classify:["consultation_id","expected_version","customer_model"],assign:["consultation_id","expected_version","sales_user_id"],stage:["consultation_id","expected_version","target_stage","fields"],edit:["consultation_id","expected_version","fields"],link_design:["consultation_id","expected_version","design_id"],drop_design:["consultation_id","expected_version","design_id"],restore_design:["consultation_id","expected_version","design_id"],set_checklist:["consultation_id","expected_version","items"],set_technical:["consultation_id","expected_version","required","reason"],mark_ready:["consultation_id","expected_version"],interaction:["consultation_id","interaction_type","channel","summary","occurred_at"],note:["consultation_id","body","pinned"],review:["consultation_id","body","request_type"],review_decide:["consultation_id","review_id","decision","decision_note"]};
      const allowed=fields[action];
      if(!allowed||Object.keys(body).some(k=>!allowed.includes(k))||allowed.some(k=>body[k]===undefined))return failure(422,"INVALID_INPUT","Supply the fields for this command.");
      if(allowed.some(k=>k.endsWith("_id")&&(typeof body[k]!=="string"||!uuid.test(body[k] as string)))||("expected_version" in body&&(!Number.isSafeInteger(body.expected_version)||Number(body.expected_version)<1)))return failure(422,"INVALID_INPUT","Supply valid identifiers and the current version.");
      if((action==="set_checklist"&&(!body.items||typeof body.items!=="object"||Array.isArray(body.items)))||(action==="set_technical"&&(typeof body.required!=="boolean"||typeof body.reason!=="string")))return failure(422,"INVALID_INPUT","Supply the design consultation fields.");
    }
    return await withAuthConnection(async client=>{
      if(action==="list"){
        const result=await client.query("select app_private.sales_pipeline_board($1,$2,$3,$4,$5,$6::uuid,$7,$8,$9) as result",[tokenHash(token),filters.get("stage"),filters.get("model"),filters.get("q"),Number(filters.get("page")??1),filters.get("owner"),filters.get("awaiting")==="1",filters.get("due_missing")==="1",Number(filters.get("page_size")??20)]);return Response.json(result.rows[0].result,{headers});
      }
      if(action==="stage"){
        const result=await client.query("select app_private.sales_advance($1,$2::uuid,$3::bigint,$4,$5::jsonb) as result",[tokenHash(token),body.consultation_id,body.expected_version,body.target_stage,JSON.stringify(body.fields??{})]);
        return Response.json(result.rows[0].result,{headers});
      }
      if(action==="edit"){
        if(!body.fields||typeof body.fields!=="object"||Array.isArray(body.fields))return failure(422,"INVALID_INPUT","Supply the lead fields.");
        const result=await client.query("select app_private.sales_update_lead($1,$2::uuid,$3::bigint,$4::jsonb) as result",[tokenHash(token),body.consultation_id,body.expected_version,JSON.stringify(body.fields)]);
        return Response.json(result.rows[0].result,{headers});
      }
      // Staff plan 1.6: Design Consultation Summary writes (CRM only; MFG-05 versions are never written here).
      if(["link_design","drop_design","restore_design","set_checklist","set_technical","mark_ready"].includes(action)){
        const payload=action==="set_checklist"?{items:body.items}:action==="set_technical"?{required:body.required,reason:body.reason}:action==="mark_ready"?{}:{design_id:body.design_id};
        const result=await client.query("select app_private.sales_design_consultation($1,$2,$3::uuid,$4::bigint,$5::jsonb) as result",[tokenHash(token),action,body.consultation_id,body.expected_version,JSON.stringify(payload)]);
        return Response.json(result.rows[0].result,{headers});
      }
      if(action==="interaction"){
        const result=await client.query("select app_private.sales_log_interaction($1,$2::uuid,$3,$4,$5,$6::timestamptz) as interaction_id",[tokenHash(token),body.consultation_id,body.interaction_type,body.channel,body.summary,body.occurred_at]);
        return Response.json(result.rows[0],{headers});
      }
      if(action==="note"||action==="review"){
        const result=await client.query("select app_private.sales_notes_reviews($1,$2,$3::uuid,$4,null,$5,null,$6::boolean) as result",[tokenHash(token),action,body.consultation_id,body.body,body.request_type??null,body.pinned??false]);
        return Response.json(result.rows[0].result,{headers});
      }
      if(action==="review_decide"){
        const result=await client.query("select app_private.sales_notes_reviews($1,'decide',$2::uuid,null,$3::uuid,$4,$5,false) as result",[tokenHash(token),body.consultation_id,body.review_id,body.decision,body.decision_note??null]);return Response.json(result.rows[0].result,{headers});
      }
      const result=await client.query("select app_private.sales_pipeline($1,$2,$3::jsonb,$4::uuid) as result",[tokenHash(token),action,JSON.stringify(body),key]);
      return Response.json(result.rows[0].result,{headers});
    });
  }catch(error){
    const code=(error as {code?:string}).code,known=ruleMessages[(error as {message?:string}).message??""];
    if(known)return failure(code==="40001"?409:422,(error as {message:string}).message,known);
    if(code==="28000")return failure(401,"AUTHENTICATION_REQUIRED","Please sign in.");
    if(code==="42501")return failure(403,"FORBIDDEN","You cannot perform this Sales operation.");
    if(code==="P0002")return failure(404,"NOT_FOUND","Lead or customer not found.");
    if(["40001","40P01","23505"].includes(code??""))return failure(409,"CONFLICT","The lead or command changed. Reload before continuing.");
    if(["22023","22P02","23514","23503"].includes(code??""))return failure(422,"INVALID_INPUT","Check classification, owner and lead state.");
    return failure(503,"SALES_UNAVAILABLE","The Sales pipeline is temporarily unavailable.");
  }
}

export async function salesLeadDetail(request:Request,id:string){
 try{const token=readSessionToken(request.headers.get("cookie"),"Staff");if(!token)return failure(401,"AUTHENTICATION_REQUIRED","Please sign in.");if(!uuid.test(id))return failure(404,"NOT_FOUND","Lead not found.");return await withAuthConnection(async client=>{const result=await client.query("select app_private.sales_lead_detail($1,$2::uuid) as result",[tokenHash(token),id]);return Response.json(result.rows[0].result,{headers});});}
 catch(error){const code=(error as {code?:string}).code;if(code==="28000")return failure(401,"AUTHENTICATION_REQUIRED","Please sign in.");if(code==="P0002")return failure(404,"NOT_FOUND","Lead not found.");return failure(503,"SALES_UNAVAILABLE","Lead details are temporarily unavailable.");}
}
