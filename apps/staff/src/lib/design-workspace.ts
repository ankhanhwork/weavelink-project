import "server-only";
import {randomUUID} from "node:crypto";
import {withAuthConnection} from "@weavelink/auth/catalog-db";
import {readSessionToken,tokenHash,sameOrigin} from "@weavelink/auth/security";
import {headers,originFor,readBody,failure} from "@weavelink/auth/server";
import {storageConfig,storageRequest,readStorageImage} from "@weavelink/auth/storage";
import {formats,finalFileFormats,scanArtwork} from "../../../storefront/src/lib/design-upload.ts";
import {uuid} from "./product-input.ts";

export async function designWorkspace(request:Request){
 try{
  const token=readSessionToken(request.headers.get("cookie"),"Staff");if(!token)return failure(401,"AUTHENTICATION_REQUIRED","Please sign in.");
  if(request.method!=="GET"&&!sameOrigin(request.headers.get("origin"),originFor("Staff")))return failure(403,"ORIGIN_DENIED","This request is not allowed.");
  return await withAuthConnection(async client=>{
   if(request.method==="GET"){
    const p=new URL(request.url).searchParams,design=p.get("design_id"),lead=p.get("lead_id"),req=p.get("request_id");
    if([...p.keys()].some(k=>!["design_id","lead_id","request_id"].includes(k))||(design?(p.size!==1||!uuid.test(design)):(!lead||p.size!==(req?2:1)||!uuid.test(lead)||(req&&!uuid.test(req)))))return failure(422,"INVALID_INPUT","Choose a valid design or lead and optional request.");
    if(!design&&!req){const context=await client.query("select app_private.staff_customer_design_context($1,$2::uuid) as result",[tokenHash(token),lead]);return Response.json(context.rows[0].result,{headers});}
    if(design){const loaded=await client.query("select app_private.staff_customer_design_read($1,$2::uuid,null) as result",[tokenHash(token),design]);return Response.json(loaded.rows[0].result,{headers});}
    const result=await client.query("select app_private.staff_design_workspace($1,'resolve',$2::uuid,$3::uuid,null,null,null,null,null,null,null,null,null,null) as result",[tokenHash(token),lead,req]);const workspace=result.rows[0].result;
    return Response.json(workspace,{headers});
   }
   let b:Record<string,unknown>;try{b=await readBody(request,4096);}catch{return failure(422,"INVALID_INPUT","Supply a JSON command.");}
   const key=request.headers.get("idempotency-key");if(!key||!uuid.test(key))return failure(422,"INVALID_KEY","Supply a UUID idempotency key.");
   // Owner decision 2026-12-19: no in-app review round, so there is no share or reply command; Staff publish the agreed final design.
   const action=b.action;   if(["import","technical_adjustment","confirm_import","share_adjustment"].includes(String(action))){
    const allowed=action==="import"?["action","lead_id","product_version_id","material_id","print_method_id","channel","asset_id","side","x","y","width","height","note"]:action==="technical_adjustment"?["action","lead_id","design_id","expected_version","asset_id","side","x","y","width","height","note"]:action==="confirm_import"?["action","lead_id","design_id","design_version_id","expected_version","channel","confirmed_at","note","interaction_id"]:["action","lead_id","design_id","expected_version"];
    const placementInvalid=(action==="import"||action==="technical_adjustment")&&(typeof b.asset_id!=="string"||!uuid.test(b.asset_id)||typeof b.side!=="string"||![b.x,b.y,b.width,b.height].every(x=>typeof x==="number"&&Number.isFinite(x)));
    const importInvalid=action==="import"&&[b.product_version_id,b.material_id,b.print_method_id].some(x=>typeof x!=="string"||!uuid.test(x));
    const adjustmentInvalid=action==="technical_adjustment"&&(typeof b.note!=="string"||b.note.trim().length<1||b.note.trim().length>500||typeof b.design_id!=="string"||!uuid.test(b.design_id)||!Number.isSafeInteger(b.expected_version));
    const confirmationInvalid=action==="confirm_import"&&(typeof b.design_id!=="string"||!uuid.test(b.design_id)||typeof b.design_version_id!=="string"||!uuid.test(b.design_version_id)||typeof b.channel!=="string"||typeof b.confirmed_at!=="string"||typeof b.note!=="string"||b.note.trim().length<1||b.note.trim().length>500||!Number.isSafeInteger(b.expected_version));
    const shareInvalid=action==="share_adjustment"&&(typeof b.design_id!=="string"||!uuid.test(b.design_id)||!Number.isSafeInteger(b.expected_version));
    if(Object.keys(b).some(k=>!allowed.includes(k))||typeof b.lead_id!=="string"||!uuid.test(b.lead_id)||placementInvalid||importInvalid||adjustmentInvalid||confirmationInvalid||shareInvalid)return failure(422,"INVALID_INPUT","Check the design action fields.");
    const result=await client.query("select app_private.staff_customer_design_action($1,$2,$3::jsonb,$4::uuid) as result",[tokenHash(token),action,JSON.stringify(b),key]);return Response.json(result.rows[0].result,{headers});
   }
   if(action!=="publish")return failure(422,"INVALID_INPUT","Choose publish or a customer-design action.");
   const allowed=["action","lead_id","request_id","design_id","expected_version","front_asset_id","back_asset_id","logo_asset_id","side","note","material","color","print_method","extra_asset_ids"];
   const ids=["lead_id","request_id","front_asset_id","back_asset_id","logo_asset_id","print_method"];
   if(Object.keys(b).some(k=>!allowed.includes(k))||ids.some(id=>typeof b[id]!=="string"||!uuid.test(b[id] as string))||(b.design_id!==undefined&&(typeof b.design_id!=="string"||!uuid.test(b.design_id)))
     ||typeof b.side!=="string"||typeof b.material!=="string"||(b.color!==undefined&&typeof b.color!=="string")||(b.note!==undefined&&(typeof b.note!=="string"||b.note.length>500)))return failure(422,"INVALID_INPUT","Supply all fields for this design action.");
   if(!Number.isSafeInteger(b.expected_version)||Number(b.expected_version)<0)return failure(422,"INVALID_INPUT","Supply the current version.");
   const extras=b.extra_asset_ids??[];
   if(!Array.isArray(extras)||extras.length>5||extras.some(id=>typeof id!=="string"||!uuid.test(id)))return failure(422,"INVALID_INPUT","Add at most five other files.");
   const note=(typeof b.note==="string"&&b.note.trim())||"Final design agreed with the customer";
   const result=await client.query("select app_private.staff_publish_final_design($1,$2::uuid,$3::uuid,$4::bigint,$5::uuid,$6::uuid,$7::uuid,$8,$9,$10::uuid,$11,$12,$13::uuid,$14::uuid[]) as result",[tokenHash(token),b.lead_id,b.request_id,b.expected_version,b.front_asset_id,b.back_asset_id,b.logo_asset_id,b.side,note,key,b.material,b.color??null,b.print_method,extras]);
   return Response.json(result.rows[0].result,{headers});
  });
 }catch(e){const code=(e as {code?:string}).code;if(code==="28000")return failure(401,"AUTHENTICATION_REQUIRED","Please sign in.");if(code==="42501")return failure(403,"FORBIDDEN","You cannot access this design.");if(code==="P0002")return failure(404,"NOT_FOUND","Design or request not found.");if(code==="40001"||code==="23505")return failure(409,"CONFLICT","The design changed. Reload it.");if(code==="22023"||code==="22P02")return failure(422,"INVALID_INPUT","Check the version, image, placement, fabric, colour and print method.");return failure(503,"DESIGN_UNAVAILABLE","Design workspace is temporarily unavailable.");}
}

export async function designWorkspaceUpload(request:Request){
 try{
  if(!sameOrigin(request.headers.get("origin"),originFor("Staff")))return failure(403,"ORIGIN_DENIED","This request is not allowed.");
  const token=readSessionToken(request.headers.get("cookie"),"Staff");if(!token)return failure(401,"AUTHENTICATION_REQUIRED","Please sign in.");
  return await withAuthConnection(async client=>{
   const identity=(await client.query("select user_id,capability from app_private.resolve_session($1,'Staff')",[tokenHash(token)])).rows[0];
   const actor=(await client.query("select staff_account_id from app_private.staff_accounts where user_id=$1 and status='Active' and roles && array['Sales','SalesAdmin']::text[]",[identity?.user_id])).rows[0];if(!actor)return failure(403,"FORBIDDEN","Sales access is required.");
   const {createHmac,timingSafeEqual}=await import("node:crypto"),cfg=storageConfig(),sign=(s:string)=>createHmac("sha256",cfg.secret).update(s).digest("base64url");
   const b=await readBody(request,4096);
   if(b.action==="start"){
    if(!Array.isArray(b.files)||b.files.length!==1)return failure(422,"INVALID_INPUT","Upload one image.");
    const f=b.files[0] as {mime?:unknown;size?:unknown};if(typeof f.mime!=="string"||!finalFileFormats[f.mime]||typeof f.size!=="number"||!Number.isInteger(f.size)||f.size<1||f.size>10485760)return failure(422,"INVALID_INPUT","Use PNG, JPEG, WebP or PDF up to 10 MiB.");
    const id=randomUUID(),ext=finalFileFormats[f.mime].extension,key=`design-images/${id}.${ext}`,upload={id,actor:identity.user_id,mime:f.mime,size:f.size,key,expires:Date.now()+1800000},raw=Buffer.from(JSON.stringify(upload)).toString("base64url"),ticket=`${raw}.${sign(raw)}`;
    const r=await storageRequest(`/object/upload/sign/${key}`,{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"});if(!r.ok)throw Error("Storage signing failed");const data=await r.json() as {url?:string};if(typeof data.url!=="string"||!data.url.startsWith("/object/upload/sign/"))throw Error("Invalid signed URL");const url=new URL(`${cfg.origin}/storage/v1${data.url}`);if(url.origin!==cfg.origin||!url.pathname.endsWith(`/object/upload/sign/${key}`))throw Error("Invalid signed URL");return Response.json({url:url.toString(),ticket},{headers});
   }
   if(b.action!=="finish"||typeof b.ticket!=="string")return failure(422,"INVALID_INPUT","Finish the image upload.");
   const [raw,sig,...rest]=b.ticket.split("."),expected=Buffer.from(sign(raw??"")),actual=Buffer.from(sig??"");if(rest.length||!raw||!sig||actual.length!==expected.length||!timingSafeEqual(actual,expected))return failure(422,"INVALID_UPLOAD","Upload ticket is invalid.");
   const u=JSON.parse(Buffer.from(raw,"base64url").toString()) as {id:string;actor:string;mime:string;size:number;key:string;expires:number};if(u.actor!==identity.user_id||u.expires<Date.now()||!uuid.test(u.id)||!finalFileFormats[u.mime]||u.key!==`design-images/${u.id}.${finalFileFormats[u.mime].extension}`)return failure(422,"INVALID_UPLOAD","Upload ticket expired or is invalid.");
   const bytes=await readStorageImage(u.key);if(bytes.length!==u.size)return failure(422,"INVALID_IMAGE","Uploaded image size changed.");if(u.mime!=="application/pdf")await scanArtwork(bytes,u.mime);else if(bytes.subarray(0,5).toString("latin1")!=="%PDF-")return failure(422,"INVALID_IMAGE","This is not a PDF file.");
   const registered=await client.query("select app_private.register_staff_design_assets($1,$2::jsonb) as assets",[tokenHash(token),JSON.stringify([{id:u.id,mime:finalFileFormats[u.mime].db,size:u.size,key:u.key}])]);return Response.json(registered.rows[0].assets[0],{headers});
  });
 }catch(e){const code=(e as {code?:string}).code;if(code==="28000")return failure(401,"AUTHENTICATION_REQUIRED","Please sign in.");return failure(422,"UPLOAD_FAILED","Image upload could not be validated.");}
}

export async function designWorkspaceImage(request:Request,designId:string,assetId:string){
 try{
  if(!uuid.test(designId)||!uuid.test(assetId))return failure(404,"NOT_FOUND","Image not found.");const token=readSessionToken(request.headers.get("cookie"),"Staff");if(!token)return failure(401,"AUTHENTICATION_REQUIRED","Please sign in.");
  // Resolving the session locks its row until commit, so commit before the slow Storage download or other commands time out.
  const row=await withAuthConnection(async client=>(await client.query("select app_private.staff_customer_design_read($1,$2::uuid,$3::uuid) as result",[tokenHash(token),designId,assetId])).rows[0].result as {storage_key:string;size_bytes:number;mime_type:string});
  const bytes=await readStorageImage(row.storage_key);if(bytes.length!==Number(row.size_bytes))throw Error("Image size mismatch");const mime=({PNG:"image/png",JPEG:"image/jpeg",WebP:"image/webp",PDF:"application/pdf"} as Record<string,string>)[row.mime_type];if(!mime)return failure(404,"NOT_FOUND","Image not found.");return new Response(new Uint8Array(bytes),{headers:{...headers,"Content-Type":mime,"X-Content-Type-Options":"nosniff","Cache-Control":"private, no-store"}});
 }catch{return failure(404,"NOT_FOUND","Image not found.");}
}
