import "server-only";
import {randomUUID} from "node:crypto";
import {headers,originFor,readBody} from "@weavelink/auth/server";
import {sameOrigin} from "@weavelink/auth/security";
import {confirmSupabasePassword} from "@weavelink/auth/supabase-auth";
import {ProductError,uuid} from "./product-input.ts";
import {asSystemAdmin,fail,staffError} from "./staff-accounts.ts";
import {POLICY_VERSION} from "../../../../packages/domain/production/planning.ts";

// S49/S50 (MFG-12, reopened 2026-11-11). Backup/restore is not offered: the current Supabase plan has no point-in-time recovery.
const json=(body:unknown,status=200)=>Response.json(body,{status,headers});
// Provider credentials remain in their provider environments. S49 reports stored bindings only.
const providers=(refs:{smtp?:boolean;vnpay?:boolean}={})=>[
  {key:"smtp",label:"SMTP reference",status:refs.smtp?"Reference configured":"Not configured"},
  {key:"vnpay",label:"VNPay reference (simulated payments)",status:refs.vnpay?"Reference configured":"Not configured"},
];
const policies=()=>({policy_version:POLICY_VERSION,flexible_incentive:"min(floor(merchandise subtotal × 5%), 250,000 VND); standard batching adds no incentive",
  waiting:"Up to 7 Monday–Friday waiting days, then 8–14 production working days (15–21 at full wait); the readiness date is day 1, weekend readiness rolls forward; nothing starts automatically at expiry"});

export async function readConfiguration(request:Request){try{
  return await asSystemAdmin(request,async(client,actor)=>{const config=(await client.query("select app_private.system_config_read($1) r",[actor])).rows[0].r;return json({...config,providers:providers(config.references),policies:policies(),
    backup:{available:false,reason:"Backups and restore are not available: the current Supabase plan has no point-in-time recovery (MFG-12 FR-003–005)."}});});
}catch(e){return staffError(e);}}

/** Validates the S49 form into the complete typed value set the database checks again. */
export function configValues(input:Record<string,unknown>){
  const errors:Record<string,string>={},fee=input.design_service_fee_vnd;
  const phone=typeof input.company_phone==="string"?input.company_phone.replace(/[\s.-]/g,""):input.company_phone;
  const address=typeof input.company_address==="string"?input.company_address.trim():input.company_address;
  if(!Number.isSafeInteger(fee)||Number(fee)<1||Number(fee)>9999999999)errors.design_service_fee_vnd="Enter a whole number from 1 to 9,999,999,999 VND.";
  if(!(phone===null||phone===""||(typeof phone==="string"&&/^\+?\d{8,15}$/.test(phone))))errors.company_phone="Enter 8–15 digits, optionally starting with +.";
  if(!(address===null||address===""||(typeof address==="string"&&[...address].length<=250)))errors.company_address="Use at most 250 characters.";
  const extra:Record<string,number|string|null>={};
  if("shipping_vnd" in input){
    const shipping=input.shipping_vnd;
    if(typeof shipping!=="number"||!Number.isSafeInteger(shipping)||shipping<0||shipping>9999999999)errors.shipping_vnd="Enter a whole amount from 0 to 9,999,999,999 VND.";
    else extra.shipping_vnd=shipping;
  }
  for(const provider of ["smtp","vnpay"]){
    const key=provider+"_secret_reference";
    if(!(key in input))continue;
    const reference=input[key];
    if(reference===null)extra[key]=null;
    else if(typeof reference==="string"&&new RegExp("^WEAVELINK_"+provider.toUpperCase()+"_REF_[A-Z][A-Z0-9_]{0,39}$").test(reference)&&process.env[reference])extra[key]=reference;
    else errors[key]="Choose an existing environment reference for this provider.";
  }
  if(Object.keys(errors).length)throw fail(422,"INVALID_INPUT",errors);
  return {...extra,design_service_fee_vnd:Number(fee),company_phone:phone||null,company_address:address||null};
}

export async function saveConfiguration(request:Request){try{
  if(!sameOrigin(request.headers.get("origin"),originFor("Staff")))throw new ProductError(403,"ORIGIN_DENIED","This request is not allowed.");
  let b:Record<string,unknown>;try{b=await readBody(request);}catch{throw new ProductError(400,"MALFORMED_REQUEST","Send a valid JSON request.");}
  const fields=["shipping_vnd","smtp_secret_reference","vnpay_secret_reference","design_service_fee_vnd","company_phone","company_address"];
  if(Object.keys(b).some(k=>!["expected_version","values","current_password"].includes(k))||!b.values||typeof b.values!=="object"||Array.isArray(b.values)||Object.keys(b.values).some(k=>!fields.includes(k)))throw fail(422,"INVALID_INPUT");
  if(!Number.isSafeInteger(b.expected_version)||Number(b.expected_version)<1)throw fail(422,"INVALID_INPUT",{expected_version:"Reload the configuration."});
  const values=configValues(b.values as Record<string,unknown>),password=typeof b.current_password==="string"?b.current_password:"";
  return await asSystemAdmin(request,async(client,actor)=>{
    // FR-007 recent reauthentication: the current password is re-checked on every save.
    const me=(await client.query("select email,auth_user_id from app_private.users where user_id=$1",[actor])).rows[0];
    if(!me||!(await confirmSupabasePassword(me.auth_user_id,me.email,password)))throw fail(401,"AUTHENTICATION_FAILED",{current_password:"Enter your current password to confirm."});
    return json((await client.query("select app_private.system_config_save($1,$2,$3,$4) r",[actor,b.expected_version,values,randomUUID()])).rows[0].r);
  });
}catch(e){return staffError(e);}}

const levels=["INFO","WARN","ERROR"],outcomes=["Succeeded","Rejected","Failed"],targets=["StaffAccount","SystemConfig"],day=86400000;
export async function searchLogs(request:Request){try{
  const q=new URL(request.url).searchParams,keys=["severity","action","outcome","target_type","target_id","buyer_organization_id","q","from","to","page","page_size"];
  if([...q.keys()].some(k=>!keys.includes(k)||q.getAll(k).length!==1))throw new ProductError(422,"INVALID_FILTER","Choose supported log filters.");
  const get=(k:string)=>q.get(k)?.trim()||null;
  // Without an explicit end the window stays open past "now", so app/database clock skew never hides the newest events.
  const to=get("to")?new Date(get("to")!):new Date(Date.now()+day),from=get("from")?new Date(get("from")!):new Date(Date.now()-30*day);
  const page=Number(get("page")??1),size=Number(get("page_size")??25),severity=get("severity"),outcome=get("outcome"),target=get("target_type"),targetId=get("target_id"),organization=get("buyer_organization_id"),action=get("action"),text=get("q");
  if(Number.isNaN(from.getTime())||Number.isNaN(to.getTime())||from>to||to.getTime()-from.getTime()>366*day||(severity&&!levels.includes(severity))||(outcome&&!outcomes.includes(outcome))
    ||(organization&&!uuid.test(organization))||(target&&!targets.includes(target))||(targetId&&!uuid.test(targetId))||(action&&!/^[A-Za-z]{1,40}$/.test(action))||(text&&text.length>100)||!Number.isInteger(page)||page<1||page>1000||!Number.isInteger(size)||size<1||size>100)
    throw new ProductError(422,"INVALID_FILTER","Choose supported log filters; the date range must be valid and at most one year.");
  return await asSystemAdmin(request,async(client,actor)=>json({...(await client.query("select app_private.audit_search($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) r",
    [actor,severity,action,outcome,target,targetId,text,from.toISOString(),to.toISOString(),page,size,organization])).rows[0].r,from:from.toISOString(),to:to.toISOString()}));
}catch(e){return staffError(e);}}
