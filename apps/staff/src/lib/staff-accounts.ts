import "server-only";
import {createHash,randomUUID} from "node:crypto";
import type {PoolClient} from "pg";
import {headers,originFor,readBody} from "@weavelink/auth/server";
import {withAuthConnection} from "@weavelink/auth/catalog-db";
import {readSessionToken,sameOrigin,tokenHash} from "@weavelink/auth/security";
import {log,requestId as currentRequestId} from "@weavelink/auth/telemetry";
import {getSupabaseUser,signOutSupabase,SupabaseAuthError,SupabaseRateLimitError,updateSupabasePassword,verifySupabaseOtp} from "@weavelink/auth/supabase-auth";
import {invitationToken} from "../../../../packages/auth/src/verification.ts";
import {deliverStaffInvitation} from "@weavelink/auth/verification-worker";
import {ProductError,uuid} from "./product-input.ts";

// S48 / MFG-03: System Admin manages Dony employees only. Rules live in app_private.staff_admin_* (see the migration).
const roles=["Sales","SalesAdmin","SystemAdmin"],statuses=["Invited","Active","Suspended","Deleted"];
const email=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const messages:Record<string,string>={
  FORBIDDEN:"System Admin access is required.",NOT_FOUND:"Staff account not found.",VERSION_CONFLICT:"This staff account changed. Reload and try again.",
  INVALID_TRANSITION:"That status change is not allowed for this account.",LAST_ADMIN:"The last active System Admin cannot be demoted, suspended or deleted.",
  OPEN_WORK:"Reassign or resolve this employee's open work first.",DUPLICATE_STAFF:"This email already has a staff account or pending invitation.",
  DUPLICATE_EMAIL:"Another account already uses this email.",IDEMPOTENCY_KEY_REUSED:"This request key was used for different details. Reload and try again.",
  AUTHENTICATION_FAILED:"Your current password is incorrect.",
  CONFIRMATION_MISMATCH:"Type the employee's work email exactly to confirm.",INVALID_INPUT:"Check the staff details.",INVALID_TOKEN:"This invitation is invalid, used or expired. Ask your System Admin to resend it.",INVALID_CODE:"This code is invalid or expired. Check the latest invitation email.",RATE_LIMITED:"Too many attempts. Try again later.",
};
export const fail=(status:number,code:string,fields:Record<string,string>={})=>new ProductError(status,code,messages[code]??"Check the request.",fields);
const json=(body:unknown,status=200)=>Response.json(body,{status,headers});

export function staffError(error:unknown){
  const e=error as {code?:string;message?:string};
  const known=error instanceof ProductError?error:typeof e.code==="string"&&/^WL\d{3}$/.test(e.code)?fail(Number(e.code.slice(2)),e.message??""):null;
  if(known)return json({error:{code:known.code,message:known.message,field_errors:known.fields,request_id:currentRequestId()}},known.status);
  const request_id=currentRequestId();
  log("error","staff account request failed",{request_id,code:e.code??"UNKNOWN"});
  if(e.code==="DB_CONNECTION_TIMEOUT"||e.code==="57014"){
    return json({error:{code:"STAFF_TIMEOUT",message:"The connection timed out. Try again in a moment.",field_errors:{},request_id}},503);
  }
  return json({error:{code:"STAFF_UNAVAILABLE",message:"This System Admin service is temporarily unavailable. Try again.",field_errors:{},request_id}},503);
}

// One auth connection: resolve the Staff session, require System Admin, run the command.
export async function asSystemAdmin<T>(request:Request,operation:(client:PoolClient,actor:string)=>Promise<T>){
  const token=readSessionToken(request.headers.get("cookie"),"Staff");if(!token)throw new ProductError(401,"AUTHENTICATION_REQUIRED","Please sign in.");
  return withAuthConnection(async client=>{
    const identity=(await client.query("select s.user_id,s.capability,a.roles from app_private.resolve_session($1,'Staff') s join app_private.staff_accounts a on a.user_id=s.user_id",[tokenHash(token)])).rows[0];
    if(!identity)throw new ProductError(401,"AUTHENTICATION_REQUIRED","Please sign in.");
    if(!(identity.roles ?? [identity.capability]).includes("SystemAdmin"))throw fail(403,"FORBIDDEN");
    return operation(client,identity.user_id);
  });
}
const mutation=(request:Request)=>{if(!sameOrigin(request.headers.get("origin"),originFor("Staff")))throw new ProductError(403,"ORIGIN_DENIED","This request is not allowed.");};
const key=(request:Request)=>{const k=request.headers.get("idempotency-key")??"";if(!uuid.test(k))throw new ProductError(400,"IDEMPOTENCY_KEY_REQUIRED","Send an Idempotency-Key UUID.");return k;};
const digest=(value:unknown)=>createHash("sha256").update(JSON.stringify(value)).digest("hex");
const requestId=()=>randomUUID();
async function body(request:Request){try{return await readBody(request);}catch{throw new ProductError(400,"MALFORMED_REQUEST","Send a valid JSON request.");}}
const version=(value:unknown)=>{if(!Number.isSafeInteger(value)||Number(value)<1)throw fail(422,"INVALID_INPUT",{expected_version:"Reload the account."});return Number(value);};
const id=(value:string)=>{if(!uuid.test(value))throw fail(404,"NOT_FOUND");return value;};

/** Validates the identity fields shared by invite and update; returns field errors S48 shows next to inputs. */
export function staffFields(input:Record<string,unknown>,required:boolean){
  const out:{full_name?:string;work_email?:string;role?:string;roles?:string[]}={},errors:Record<string,string>={};
  if(input.full_name!==undefined||required){const v=typeof input.full_name==="string"?input.full_name.trim():"";if([...v].length<1||[...v].length>100)errors.full_name="Enter 1–100 characters.";else out.full_name=v;}
  if(input.work_email!==undefined||required){const v=typeof input.work_email==="string"?input.work_email.trim().toLowerCase():"";if(v.length>254||!email.test(v))errors.work_email="Enter a valid work email.";else out.work_email=v;}
  if(input.roles!==undefined){
    const selected=input.roles;
    if(input.role!==undefined||!Array.isArray(selected)||selected.length<1||selected.length>3||new Set(selected).size!==selected.length||
      selected.some(role=>typeof role!=="string"||!roles.includes(role)))errors.roles="Choose at least one distinct Staff role.";
    else out.roles=[...selected].sort();
  }else if(input.role!==undefined||required){if(!roles.includes(String(input.role)))errors.role="Choose Sales, Sales Admin or System Admin.";else out.role=String(input.role);}
  if(Object.keys(errors).length)throw fail(422,"INVALID_INPUT",errors);
  return out;
}

export async function listStaff(request:Request){try{
  const q=new URL(request.url).searchParams,role=q.get("role")||null,status=q.get("status")||null,query=q.get("q")?.trim()||null,page=Number(q.get("page")??1),size=Number(q.get("page_size")??20);
  if([...q.keys()].some(k=>!["role","status","q","page","page_size"].includes(k)||q.getAll(k).length!==1)||(role&&!roles.includes(role))||(status&&!statuses.includes(status))||(query&&query.length>100)||!Number.isInteger(page)||page<1||page>1000||![10,20,50].includes(size))
    throw new ProductError(422,"INVALID_FILTER","Choose supported staff filters.");
  return await asSystemAdmin(request,async(client,actor)=>{
    if(status) return json((await client.query("select app_private.staff_admin_list($1,$2,$3,$4,$5,$6) r",[actor,role,status,query,page,size])).rows[0].r);
    const result=await client.query(`with visible_staff as (
      select s.staff_account_id,u.full_name from app_private.staff_accounts s join app_private.users u using(user_id)
      where s.status<>'Deleted' and ($2::text is null or $2=any(s.roles))
        and ($3::text is null or u.full_name ilike '%'||$3||'%' or u.email ilike '%'||$3||'%')
    ), page_rows as (
      select * from visible_staff order by full_name,staff_account_id limit $5 offset ($4-1)*$5
    )
    select jsonb_build_object('total',(select count(*) from visible_staff),'page',$4::integer,'page_size',$5::integer,
      'staff_accounts',coalesce(jsonb_agg(app_private.staff_admin_detail($1,staff_account_id) order by full_name,staff_account_id),'[]'::jsonb)) r
    from page_rows`,[actor,role,query,page,size]);
    return json(result.rows[0].r);
  });
}catch(e){return staffError(e);}}

export async function staffDetail(request:Request,staffId:string){try{id(staffId);
  return await asSystemAdmin(request,async(client,actor)=>json((await client.query("select app_private.staff_admin_detail($1,$2) r",[actor,staffId])).rows[0].r));
}catch(e){return staffError(e);}}

export async function inviteStaff(request:Request){try{mutation(request);const k=key(request),b=await body(request);
  if(Object.keys(b).some(x=>!["full_name","work_email","role","roles"].includes(x)))throw fail(422,"INVALID_INPUT");
  const f=staffFields(b,true),invitation=randomUUID();
  const result=await asSystemAdmin(request,async(client,actor)=>(await client.query(
    f.roles ? "select app_private.staff_admin_invite($1,$2,$3,$4,$5,$6::text[],$7,$8,$9) r" : "select app_private.staff_admin_invite($1,$2,$3,$4,$5,$6::text,$7,$8,$9) r",
    [actor,k,digest(f),f.full_name,f.work_email,f.roles??f.role,invitation,tokenHash(invitationToken(invitation)),requestId()])).rows[0].r);
  // After commit: one delivery attempt; a replayed request reports the stored invitation instead.
  const delivery_status=result.invitation_id===invitation?await deliverStaffInvitation(invitation):undefined;
  return json({...result,...(delivery_status?{delivery_status}:{})},201);
}catch(e){return staffError(e);}}

export async function updateStaff(request:Request,staffId:string){try{mutation(request);id(staffId);const b=await body(request);
  if(Object.keys(b).some(x=>!["expected_version","full_name","work_email","role","roles","status"].includes(x)))throw fail(422,"INVALID_INPUT");
  const changes:Record<string,unknown>=staffFields(b,false);
  if(b.status!==undefined){if(!["Active","Suspended"].includes(String(b.status)))throw fail(422,"INVALID_INPUT",{status:"Choose Active or Suspended."});changes.status=String(b.status);}
  if(!Object.keys(changes).length)throw fail(422,"INVALID_INPUT");
  return await asSystemAdmin(request,async(client,actor)=>json((await client.query("select app_private.staff_admin_update($1,$2,$3,$4,$5) r",[actor,staffId,version(b.expected_version),changes,requestId()])).rows[0].r));
}catch(e){return staffError(e);}}

export async function resendInvitation(request:Request,staffId:string){try{mutation(request);id(staffId);const b=await body(request);const invitation=randomUUID();
  const result=await asSystemAdmin(request,async(client,actor)=>(await client.query("select app_private.staff_admin_resend($1,$2,$3,$4,$5,$6) r",
    [actor,staffId,version(b.expected_version),invitation,tokenHash(invitationToken(invitation)),requestId()])).rows[0].r);
  return json({...result,delivery_status:await deliverStaffInvitation(invitation)});
}catch(e){return staffError(e);}}

export async function deleteStaff(request:Request,staffId:string){try{mutation(request);id(staffId);const k=key(request),b=await body(request);
  if(typeof b.confirmation!=="string"||b.confirmation.length>254)throw fail(422,"CONFIRMATION_MISMATCH");
  const expected=version(b.expected_version);
  return await asSystemAdmin(request,async(client,actor)=>json((await client.query("select app_private.staff_admin_delete($1,$2,$3,$4,$5,$6,$7) r",
    [actor,staffId,expected,b.confirmation,k,digest({staffId,expected,confirmation:String(b.confirmation).trim().toLowerCase()}),requestId()])).rows[0].r));
}catch(e){return staffError(e);}}

/** S08 invitation acceptance: the invitee proves the invited email with the emailed link or 6-digit code (Supabase Auth). */
export async function invitation(request:Request){try{
  if(!sameOrigin(request.headers.get("origin"),originFor("Staff")))throw new ProductError(403,"ORIGIN_DENIED","This request is not allowed.");
  const b=await body(request);
  if(typeof b.token!=="string"||!/^[a-f0-9]{64}$/.test(b.token)||!["lookup","accept"].includes(String(b.action)))throw fail(409,"INVALID_TOKEN");
  const hash=tokenHash(b.token);
  const inv=await withAuthConnection(async client=>(await client.query("select l.email,l.full_name,l.role,l.has_password,u.auth_user_id,a.roles from app_private.staff_invitation_lookup($1) l join app_private.users u using(user_id) join app_private.staff_accounts a using(user_id)",[hash])).rows[0]);
  if(!inv)throw fail(409,"INVALID_TOKEN");
  if(b.action==="lookup")return json({email:inv.email,full_name:inv.full_name,role:inv.role,roles:inv.roles,has_password:inv.has_password});
  const password=typeof b.password==="string"?b.password:"";
  // Validate before using the code: a verified code is consumed and cannot be retried.
  if(!inv.has_password){
    if([...password].length<12||[...password].length>128)throw fail(422,"INVALID_INPUT",{password:"Use 12–128 characters."});
    if(password!==b.confirmation)throw fail(422,"INVALID_INPUT",{confirmation:"Passwords do not match."});
  }
  let access=typeof b.access_token==="string"&&b.access_token.length<=8192?b.access_token:null;
  if(!access){
    if(typeof b.code!=="string"||!/^\d{6}$/.test(b.code))throw fail(422,"INVALID_INPUT",{code:"Enter the 6-digit code from your invitation email."});
    // New identities receive an invite code; existing ones (or a re-sent invite to a known email) receive a sign-in code.
    access=((await verifySupabaseOtp(inv.email,b.code,"invite"))??(await verifySupabaseOtp(inv.email,b.code,"email")))?.accessToken??null;
    if(!access)throw fail(409,"INVALID_CODE",{code:"Enter the latest 6-digit code."});
  }
  try{
    const user=await getSupabaseUser(access);
    if(!user||user.email!==inv.email||(inv.auth_user_id&&user.id!==inv.auth_user_id))throw fail(409,"INVALID_TOKEN");
    if(!inv.has_password)await updateSupabasePassword(access,password);
    await withAuthConnection(client=>client.query("select app_private.staff_accept_invitation($1,$2)",[hash,user.id]));
  }finally{await signOutSupabase(access).catch(()=>{});}
  return json({return_to:"/staff/login"});
}catch(e){
  if(e instanceof SupabaseRateLimitError)return staffError(fail(429,"RATE_LIMITED"));
  if(e instanceof SupabaseAuthError&&e.status===422)return staffError(fail(422,"INVALID_INPUT",{password:"Choose a stronger password."}));
  return staffError(e);
}}
