import "server-only";
import {withAuthConnection} from "@weavelink/auth/catalog-db";
import {readSessionToken,tokenHash,sameOrigin} from "@weavelink/auth/security";
import {headers,originFor,readBody,failure} from "@weavelink/auth/server";
import {uuid} from "./product-input.ts";

export async function salesPipeline(request:Request){
  try{
    const token=readSessionToken(request.headers.get("cookie"),"Staff");
    if(!token)return failure(401,"AUTHENTICATION_REQUIRED","Please sign in.");
    let action="list",body:Record<string,unknown>={},key:string|null=null;
    const filters=new URL(request.url).searchParams;
    if(request.method==="GET"&&([...filters.keys()].some(k=>!["stage","model","q","page"].includes(k)||filters.getAll(k).length!==1))){return failure(422,"INVALID_FILTER","Choose supported pipeline filters.");}
    if(request.method==="GET"){
      const stage=filters.get("stage"),model=filters.get("model"),search=filters.get("q"),page=Number(filters.get("page")??1);
      if(!Number.isInteger(page)||page<1||page>10000||(stage&&!['LEAD_IN','ASSIGNED','CONTACTED','QUALIFIED','DESIGN_CONSULTATION','PROPOSAL_QUOTATION','CLOSED_WON','CLOSED_LOST'].includes(stage))||(model&&!['BusinessBuyer','ResellerShop'].includes(model))||(search&&search.length>100))return failure(422,"INVALID_FILTER","Choose a supported stage, customer type, search and page.");
    }
    if(request.method==="POST"){
      if(!sameOrigin(request.headers.get("origin"),originFor("Staff")))return failure(403,"ORIGIN_DENIED","This request is not allowed.");
      try{body=await readBody(request,4096);}catch{return failure(422,"INVALID_INPUT","Supply a JSON command.");}
      action=String(body.action);delete body.action;key=request.headers.get("idempotency-key");
      if(!key||!uuid.test(key))return failure(422,"INVALID_KEY","Supply a UUID idempotency key.");
      const fields:Record<string,string[]>={create:["customer_id"],classify:["consultation_id","expected_version","customer_model"],assign:["consultation_id","expected_version","sales_user_id"],stage:["consultation_id","expected_version","target_stage","fields"],interaction:["consultation_id","interaction_type","channel","summary","occurred_at"],note:["consultation_id","body","pinned"],review:["consultation_id","body","request_type"],review_decide:["consultation_id","review_id","decision","decision_note"]};
      const allowed=fields[action];
      if(!allowed||Object.keys(body).some(k=>!allowed.includes(k))||allowed.some(k=>body[k]===undefined))return failure(422,"INVALID_INPUT","Supply the fields for this command.");
      if(allowed.some(k=>k.endsWith("_id")&&(typeof body[k]!=="string"||!uuid.test(body[k] as string)))||("expected_version" in body&&(!Number.isSafeInteger(body.expected_version)||Number(body.expected_version)<1)))return failure(422,"INVALID_INPUT","Supply valid identifiers and the current version.");
    }
    return await withAuthConnection(async client=>{
      if(action==="list"){
        const stage=filters.get("stage"),model=filters.get("model"),search=filters.get("q"),page=Number(filters.get("page")??1);
        const result=await client.query("select app_private.sales_pipeline_search($1,$2,$3,$4,$5) as result",[tokenHash(token),stage,model,search,page]);return Response.json(result.rows[0].result,{headers});
      }
      if(action==="stage"){
        const result=await client.query("select app_private.sales_advance($1,$2::uuid,$3::bigint,$4,$5::jsonb) as result",[tokenHash(token),body.consultation_id,body.expected_version,body.target_stage,JSON.stringify(body.fields??{})]);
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
    const code=(error as {code?:string}).code;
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
