import "server-only";
import {createHmac,timingSafeEqual,randomUUID} from "node:crypto";
import sharp from "sharp";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {storageConfig,storageRequest,readStorageImage} from "@weavelink/auth/storage";
import {readBody,headers,originFor,failure} from "@weavelink/auth/server";
import {sameOrigin} from "@weavelink/auth/security";
import {authorized,errorResponse} from "./product-admin.ts";
import {ProductError,uuid} from "./product-input.ts";
type Upload={id:string;mime:string;size:number;key:string;actor:string;expires:number};
const formats:Record<string,{extension:string;db:string;format:string}>={"image/png":{extension:"png",db:"PNG",format:"png"},"image/jpeg":{extension:"jpg",db:"JPEG",format:"jpeg"},"image/webp":{extension:"webp",db:"WebP",format:"webp"}};
function signature(value:string){return createHmac("sha256",storageConfig().secret).update(value).digest("base64url");}
function ticket(u:Upload){const value=Buffer.from(JSON.stringify(u)).toString("base64url");return `${value}.${signature(value)}`;}
function verify(value:unknown,actor:string):Upload {
  if(typeof value!=="string"||value.length>2048)throw new ProductError(422,"INVALID_UPLOAD","Upload ticket is invalid.");
  const [raw,sig,...rest]=value.split(".");if(!raw||!sig||rest.length)throw new ProductError(422,"INVALID_UPLOAD","Upload ticket is invalid.");
  const expected=Buffer.from(signature(raw)),actual=Buffer.from(sig);if(actual.length!==expected.length||!timingSafeEqual(expected,actual))throw new ProductError(422,"INVALID_UPLOAD","Upload ticket is invalid.");
  const u=JSON.parse(Buffer.from(raw,"base64url").toString("utf8")) as Upload;
  if(u.actor!==actor||u.expires<Date.now()||!uuid.test(u.id)||!formats[u.mime]||u.key!==`product-images/${u.id}.${formats[u.mime].extension}`)throw new ProductError(422,"INVALID_UPLOAD","Upload ticket expired or belongs to another session.");
  return u;
}
export async function validateImage(data:Buffer,mime:string) {
  if(!data.length||data.length>10485760||!formats[mime])throw new ProductError(422,"INVALID_IMAGE","Choose PNG/JPEG/WebP up to 10 MiB.");
  try{
    const image=sharp(data,{limitInputPixels:16000000,failOn:"warning"});const metadata=await image.metadata();
    if(metadata.format!==formats[mime].format||(metadata.pages??1)>1)throw new Error("Invalid format");
    await image.raw().toBuffer();
  }catch{throw new ProductError(422,"INVALID_IMAGE","Image bytes are corrupt, oversized or do not match the declared type.");}
}
export async function productImages(request:Request) {
  try{
    if(!sameOrigin(request.headers.get("origin"),originFor("Staff")))return failure(403,"ORIGIN_DENIED","This request is not allowed.");
    return await authorized(request,async(client,actor)=>{
      storageConfig();let b:Record<string,unknown>;try{b=await readBody(request);}catch{throw new ProductError(400,"INVALID_REQUEST","Use bounded JSON.");}
      if(b.action==="start"){
        if(Object.keys(b).some(k=>!["action","files"].includes(k))||!Array.isArray(b.files)||b.files.length<1||b.files.length>5)throw new ProductError(422,"INVALID_IMAGES","Select 1–5 images.");
        const uploads:Upload[]=b.files.map((f:unknown)=>{
          if(!f||typeof f!=="object"||!("mime"in f)||!("size"in f)||typeof f.mime!=="string"||!formats[f.mime]||typeof f.size!=="number"||!Number.isInteger(f.size)||f.size<1||f.size>10485760)throw new ProductError(422,"INVALID_IMAGES","PNG/JPEG/WebP up to 10 MiB each.");
          const id=randomUUID();return {id,mime:f.mime,size:f.size,key:`product-images/${id}.${formats[f.mime].extension}`,actor,expires:Date.now()+30*60*1000};
        });
        const result=[];
        for(const u of uploads){const r=await storageRequest(`/object/upload/sign/${u.key}`,{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"});if(!r.ok)throw new Error("Signing failed");const body=await r.json();if(typeof body.url!=="string"||!body.url.startsWith("/object/upload/sign/"))throw new Error("Invalid upload response");const signed=new URL(`${storageConfig().origin}/storage/v1${body.url}`);
          if(signed.origin!==storageConfig().origin||!signed.pathname.endsWith(`/object/upload/sign/${u.key}`))throw new Error("Invalid signed upload URL");
          result.push({url:signed.toString(),ticket:ticket(u)});
        }
        return Response.json({uploads:result},{headers});
      }
      if(b.action!=="finish"||Object.keys(b).some(k=>!["action","tickets"].includes(k))||!Array.isArray(b.tickets)||b.tickets.length<1||b.tickets.length>5)throw new ProductError(422,"INVALID_IMAGES","Submit 1–5 upload tickets.");
      const uploads=b.tickets.map(t=>verify(t,actor));if(new Set(uploads.map(u=>u.id)).size!==uploads.length)throw new ProductError(422,"INVALID_IMAGES","Duplicate upload ticket.");
      // All bytes must pass before any Safe metadata is inserted.
      for(const u of uploads){const data=await readStorageImage(u.key);if(data.length!==u.size)throw new ProductError(422,"INVALID_IMAGE","Image size does not match the upload.");await validateImage(data,u.mime);}
      for(const u of uploads)await client.query(`insert into app_private.assets(asset_id,ownership,mime_type,scan_status,storage_key,size_bytes) values($1,'Dony',$2,'Safe',$3,$4) on conflict(asset_id) do nothing`,[u.id,formats[u.mime].db,u.key,u.size]);
      return Response.json({images:uploads.map(u=>({id:u.id,label:u.key}))},{headers});
    });
  }catch(error){return errorResponse(error);}
}
// Sales may open only images that belong to a Published product.
const publishedImage=`and (exists(select 1 from app_private.product_images i join app_private.product_versions v using(product_version_id) join app_private.products p on p.product_id=v.product_id and p.current_version=v.version where i.asset_id=a.asset_id and p.status='Published')
  or exists(select 1 from app_private.product_variant_images vi join app_private.products p using(product_id) where vi.asset_id=a.asset_id and p.status='Published'))`;
export async function productImage(request:Request,id:string,publishedOnly=false){
  try{
    if(!uuid.test(id))return failure(404,"NOT_FOUND","Image not found.");
    const asset=await authorized(request,async client=>(await client.query(`select a.storage_key,a.size_bytes,a.mime_type from app_private.assets a where a.asset_id=$1 ${publishedOnly?publishedImage:""}`,[id])).rows[0],publishedOnly?["Sales","SalesAdmin"]:undefined);
    if(!asset)return failure(404,"NOT_FOUND","Image not found.");
    let data:Buffer;
    if(/^demo-assets\/[a-f0-9-]{36}\.png$/.test(asset.storage_key)){
      data=await readFile(path.join(process.cwd(),"../storefront",asset.storage_key));
      if(!data.subarray(0,8).equals(Buffer.from("89504e470d0a1a0a","hex")))throw new Error("Invalid illustration");
    }else data=await readStorageImage(asset.storage_key);
    if(data.length!==Number(asset.size_bytes))throw new Error("Invalid stored image");
    const mime=({PNG:"image/png",JPEG:"image/jpeg",WebP:"image/webp"} as Record<string,string>)[asset.mime_type];if(!mime)return failure(404,"NOT_FOUND","Image not found.");
    return new Response(new Uint8Array(data),{headers:{...headers,"Content-Type":mime,"X-Content-Type-Options":"nosniff"}});
  }catch(error){return errorResponse(error);}
}
