import type {PoolClient} from "pg";
import {sendSupabaseInvitation,SupabaseRateLimitError} from "@weavelink/auth/supabase-auth";
import "server-only";
import {withAuthConnection} from "@weavelink/auth/catalog-db";
import {readSessionToken,tokenHash,sameOrigin} from "@weavelink/auth/security";
import {headers,originFor,readBody,failure} from "@weavelink/auth/server";
import { orderStates } from "../../../../packages/domain/orders/model.ts";
import {uuid} from "./product-input.ts";

// S27 §4 "Move rejected": the server gate names what is missing; the board shows this text and reloads.
/** Emails the activation link and remembers which Supabase identity it belongs to. */
async function invite(client:PoolClient,userId:string,email:string,needsIdentity:boolean){
  const identity=await sendSupabaseInvitation(email,new URL("/activate",originFor("Customer")).href);
  if(identity)await client.query("update app_private.users set auth_user_id=$2,updated_at=clock_timestamp() where user_id=$1",[userId,identity.id]);
  else if(needsIdentity)throw new Error("EMAIL_ALREADY_USED");
}

const ruleMessages:Record<string,string>={
  INVALID_EMAIL:"Enter a valid email address.",
  EMAIL_NOT_CUSTOMER:"This email belongs to an account that cannot be a customer. Use another email.",
  EMAIL_TAKEN:"Another account already uses this email.",
  EMAIL_ALREADY_USED:"This email is already registered for sign-in. Ask the customer to sign in, or use another email.",
  ALREADY_ACTIVATED:"This customer has already activated the account.",
  INTERACTION_REQUIRED:"Log an interaction with the customer after the assignment before moving to Contacted.",
  QUOTE_CONFIRMATION_REQUIRED:"Confirm that the customer agreed to proceed with the quotation.",
  QUALIFICATION_REQUIRED:"Fill requirement summary (10–200 characters), product interest, estimated quantity and requested deadline first.",
  DESIGN_SOURCE_REQUIRED:"Set the design source before moving to Design & Spec Alignment.",
  DESIGN_NOT_READY:"Design readiness must be Ready for quotation before Proposal / Quotation.",
  INVALID_STAGE_MOVE:"Leads cannot be moved back or to that stage.",
  CLOSED_WON_AUTOMATIC:"Closed Won is set automatically when the deposit is confirmed.",
  LOST_REASON_REQUIRED:"Choose a lost reason; Other needs a note (up to 500 characters).",
  ACTIVE_ORDER:"This lead has an active order. Cancel or complete it before closing the lead as lost.",
  REOPEN_OWNER_REQUIRED:"Only a classified lead with an active Sales owner can be reopened.",
  OPEN_LEAD_EXISTS:"This customer already has an open lead.",
  DUPLICATE_OPEN_LEAD:"This customer already has an open lead.",
  INVALID_CLASSIFICATION:"Choose Business Buyer or Individual Buyer.",
  MODEL_CONFLICT:"This customer already ordered as a different customer type.",
  LEAD_CLOSED:"Closed leads cannot be edited. Reopen the lead first.",
  INVALID_CONTACT_FIELDS:"Check the contact fields: phone 8–20 digits, company up to 200 characters, position up to 100.",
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
    const salesView=filters.get("scope")==="sales";
    const orderStatus=filters.get("order_status"),product=filters.get("product"),from=filters.get("from"),to=filters.get("to");
    const caseList=filters.get("cases")==="1",period=filters.get("period");
    const statuses=orderStatus?.split(",")??[];
    const dateOnly=(value:string)=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value));
    if ((filters.has("scope")&&!salesView)||(period&&(!caseList||!["today","all","custom"].includes(period)))
      ||(orderStatus&&((!caseList&&statuses.length!==1)||statuses.length>orderStates.length
        ||new Set(statuses).size!==statuses.length||statuses.some(status=>!(orderStates as readonly string[]).includes(status))))
      ||(product&&product.length>200)||(from&&!dateOnly(from))||(to&&!dateOnly(to))||(from&&to&&from>to)
      ||(filters.has("unlinked")&&filters.get("unlinked")!=="1")) return failure(422,"INVALID_FILTER","Choose supported pipeline filters.");
    if(request.method==="GET"&&([...filters.keys()].some(k=>!["stage","model","q","page","page_size","owner","awaiting","due_missing","scope","order_status","product","from","to","unlinked","cases","period"].includes(k)||filters.getAll(k).length!==1)
      || (filters.has("cases")&&filters.get("cases")!=="1"))){return failure(422,"INVALID_FILTER","Choose supported pipeline filters.");}
    if(request.method==="GET"){
      const stage=filters.get("stage"),model=filters.get("model"),search=filters.get("q"),page=Number(filters.get("page")??1),size=Number(filters.get("page_size")??20),owner=filters.get("owner");
      if(!Number.isInteger(page)||page<1||page>10000||!Number.isInteger(size)||size<1||size>100||(stage&&!['LEAD_IN','ASSIGNED','CONTACTED','DESIGN_CONSULTATION','PROPOSAL_QUOTATION','SAMPLE_CONTRACT','CLOSED_WON','CLOSED_LOST'].includes(stage))||(model&&!['BusinessBuyer','ResellerShop','Individual','Unclassified'].includes(model))||(search&&search.length>100)||(owner&&!uuid.test(owner))||["awaiting","due_missing"].some(k=>filters.has(k)&&filters.get(k)!=="1"))return failure(422,"INVALID_FILTER","Choose a supported stage, customer type, owner, search and page.");
    }
    if(request.method==="POST"){
      if(!sameOrigin(request.headers.get("origin"),originFor("Staff")))return failure(403,"ORIGIN_DENIED","This request is not allowed.");
      try{body=await readBody(request,4096);}catch{return failure(422,"INVALID_INPUT","Supply a JSON command.");}
      action=String(body.action);delete body.action;key=request.headers.get("idempotency-key");
      if(!key||!uuid.test(key))return failure(422,"INVALID_KEY","Supply a UUID idempotency key.");
      const fields:Record<string,string[]>={create:["customer_id","customer_model"],add_lead:["customer_email","customer_name","customer_model","fields"],resend_invite:["consultation_id","email"],classify:["consultation_id","expected_version","customer_model"],assign:["consultation_id","expected_version","sales_user_id"],stage:["consultation_id","expected_version","target_stage","fields"],edit:["consultation_id","expected_version","fields"],edit_contact:["consultation_id","expected_version","fields"],link_design:["consultation_id","expected_version","design_id"],drop_design:["consultation_id","expected_version","design_id"],restore_design:["consultation_id","expected_version","design_id"],set_checklist:["consultation_id","expected_version","items"],set_technical:["consultation_id","expected_version","required","reason"],mark_ready:["consultation_id","expected_version"],interaction:["consultation_id","interaction_type","channel","summary","occurred_at"],note:["consultation_id","body","pinned"],review:["consultation_id","body","request_type"],review_decide:["consultation_id","review_id","decision","decision_note"]};
      const allowed=fields[action];
      if(!allowed||Object.keys(body).some(k=>!allowed.includes(k))||allowed.some(k=>body[k]===undefined))return failure(422,"INVALID_INPUT","Supply the fields for this command.");
      if(allowed.some(k=>k.endsWith("_id")&&(typeof body[k]!=="string"||!uuid.test(body[k] as string)))||("expected_version" in body&&(!Number.isSafeInteger(body.expected_version)||Number(body.expected_version)<1)))return failure(422,"INVALID_INPUT","Supply valid identifiers and the current version.");
      if((action==="set_checklist"&&(!body.items||typeof body.items!=="object"||Array.isArray(body.items)))||(action==="set_technical"&&(typeof body.required!=="boolean"||typeof body.reason!=="string")))return failure(422,"INVALID_INPUT","Supply the design consultation fields.");
    }
    return await withAuthConnection(async client=>{
      if(action==="list"){
        if(filters.get("cases")==="1"){
          const projection=Object.fromEntries(["stage","q","owner","awaiting","due_missing","order_status","product","from","to","period"]
            .flatMap(key=>{const value=filters.get(key)?.trim();return value?[[key,value]]:[];}));
          const result=await client.query("select app_private.sales_cases($1,$2,$3,$4,$5,$6::jsonb) as result",[
            tokenHash(token),salesView,filters.get("model"),Number(filters.get("page")??1),Number(filters.get("page_size")??20),JSON.stringify(projection),
          ]);
          return Response.json(result.rows[0].result,{headers});
        }
        const result=await client.query("select app_private.sales_pipeline_workspace($1,$2,$3,$4,$5,$6::uuid,$7,$8,$9,$10,$11,$12,$13::date,$14::date,$15) as result",[tokenHash(token),filters.get("stage"),filters.get("model"),filters.get("q")?.trim()||null,Number(filters.get("page")??1),filters.get("owner"),filters.get("awaiting")==="1",filters.get("due_missing")==="1",Number(filters.get("page_size")??20),salesView,orderStatus,product?.trim()||null,from,to,filters.get("unlinked")==="1"]);return Response.json(result.rows[0].result,{headers});
      }
      if(salesView){
        if(["create","add_lead","resend_invite","classify","assign","review_decide"].includes(action))return failure(403,"FORBIDDEN","You cannot perform this Sales operation.");
        const projection=await client.query("select app_private.sales_pipeline_lead($1,true,$2::uuid) as result",[tokenHash(token),body.consultation_id]);
        const lead=projection.rows[0].result.lead;
        if(action==="stage"&&["CLOSED_WON","CLOSED_LOST"].includes(lead.pipeline_stage))return failure(403,"FORBIDDEN","You cannot perform this Sales operation.");
      }
      if(action==="stage"){
        const result=await client.query("select app_private.sales_advance($1,$2::uuid,$3::bigint,$4,$5::jsonb) as result",[tokenHash(token),body.consultation_id,body.expected_version,body.target_stage,JSON.stringify(body.fields??{})]);
        return Response.json(result.rows[0].result,{headers});
      }
      if(action==="add_lead"){
        if(!body.fields||typeof body.fields!=="object"||Array.isArray(body.fields))return failure(422,"INVALID_INPUT","Supply the lead fields.");
        const result=await client.query("select app_private.sales_add_lead($1,$2::jsonb,$3::uuid) as result",[tokenHash(token),JSON.stringify(body),key]);
        const {send_invite,customer_user_id,email,...lead}=result.rows[0].result;
        // Inside the same transaction: a lead whose email cannot be sent is not kept.
        if(send_invite)await invite(client,customer_user_id,email,true);
        return Response.json({...lead,invited:Boolean(send_invite)},{headers});
      }
      if(action==="resend_invite"){
        const target=(await client.query("select app_private.sales_invite_target($1,$2::uuid,$3) as result",[tokenHash(token),body.consultation_id,String(body.email)])).rows[0].result;
        await invite(client,target.user_id,target.email,target.changed);
        return Response.json({email:target.email},{headers});
      }
      if(action==="edit_contact"){
        if(!body.fields||typeof body.fields!=="object"||Array.isArray(body.fields))return failure(422,"INVALID_INPUT","Supply the contact fields.");
        const result=await client.query("select app_private.sales_update_contact($1,$2::uuid,$3::bigint,$4::jsonb) as result",[tokenHash(token),body.consultation_id,body.expected_version,JSON.stringify(body.fields)]);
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
    if(error instanceof SupabaseRateLimitError)return failure(429,"RATE_LIMITED","Too many emails were sent. Try again later.");
    if(code==="28000")return failure(401,"AUTHENTICATION_REQUIRED","Please sign in.");
    if(code==="42501")return failure(403,"FORBIDDEN","You cannot perform this Sales operation.");
    if(code==="P0002")return failure(404,"NOT_FOUND","Lead or customer not found.");
    if(["40001","40P01","23505"].includes(code??""))return failure(409,"CONFLICT","The lead or command changed. Reload before continuing.");
    if(["22023","22P02","23514","23503"].includes(code??""))return failure(422,"INVALID_INPUT","Check classification, owner and lead state.");
    return failure(503,"SALES_UNAVAILABLE","The Sales pipeline is temporarily unavailable.");
  }
}

async function scopedPipelineRecord(request: Request, id: string, kind: "lead" | "order") {
  const token = readSessionToken(request.headers.get("cookie"), "Staff");
  if (!token) return failure(401, "AUTHENTICATION_REQUIRED", "Please sign in.");
  if (!uuid.test(id)) return failure(404, "NOT_FOUND", "This record is not available in your scope.");
  const salesView = new URL(request.url).searchParams.get("scope") === "sales";
  try {
    return await withAuthConnection(async client => {
      const query = kind === "lead"
        ? "select app_private.sales_pipeline_lead($1,$2,$3::uuid) as result"
        : "select app_private.sales_pipeline_focus($1,$2,$3::uuid) as result";
      const result = await client.query(query, [tokenHash(token), salesView, id]);
      return Response.json(result.rows[0].result, { headers });
    });
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "28000") return failure(401, "AUTHENTICATION_REQUIRED", "Please sign in.");
    if (code === "42501" || code === "P0002") return failure(404, "NOT_FOUND", "This record is not available in your scope.");
    return failure(503, "SALES_UNAVAILABLE", "Sales Pipeline is temporarily unavailable.");
  }
}

export const salesLeadDetail = (request: Request, id: string) => scopedPipelineRecord(request, id, "lead");
export const salesPipelineFocus = (request: Request, id: string) => scopedPipelineRecord(request, id, "order");

export async function salesCaseDetail(request: Request, id: string) {
  const token=readSessionToken(request.headers.get("cookie"),"Staff");
  if(!token)return failure(401,"AUTHENTICATION_REQUIRED","Please sign in.");
  if(!uuid.test(id))return failure(404,"NOT_FOUND","This case is not available in your scope.");
  const query=new URL(request.url).searchParams;
  try {
    const result=await withAuthConnection(async client=>client.query(
      "select app_private.sales_case_detail($1,$2,$3::uuid,$4) as result",
      [tokenHash(token),query.get("scope")==="sales",id,query.get("by")==="order"],
    ));
    return Response.json(result.rows[0].result,{headers});
  } catch (error) {
    const code=(error as {code?:string}).code;
    if(code==="28000")return failure(401,"AUTHENTICATION_REQUIRED","Please sign in.");
    if(code==="P0002"||code==="42501")return failure(404,"NOT_FOUND","This case is not available in your scope.");
    return failure(503,"SALES_UNAVAILABLE","Sales Pipeline is temporarily unavailable.");
  }
}

export async function salesLeadOrders(request: Request, id: string) {
  const result = await salesLeadDetail(request, id);
  if (!result.ok) return result;
  const { orders } = await result.json();
  return Response.json({ orders }, { headers });
}
