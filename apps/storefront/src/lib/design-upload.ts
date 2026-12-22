import "server-only";
import {createHmac,timingSafeEqual} from "node:crypto";
import type {PoolClient} from "pg";
import sharp from "sharp";
import {storageConfig,readStorageImage} from "@weavelink/auth/storage";
import {DesignError,uuid} from "../../../../packages/domain/design/model.ts";
import {isLogoSvg,MAX_SVG} from "../../../../packages/domain/design/vector.ts";
export const formats:Record<string,{extension:string;db:string;format:string}>={"image/png":{extension:"png",db:"PNG",format:"png"},"image/jpeg":{extension:"jpg",db:"JPEG",format:"jpeg"},"image/webp":{extension:"webp",db:"WebP",format:"webp"}};
// Staff may also send final files (a technical drawing, for example) as PDF; Customer uploads stay images only.
export const finalFileFormats:typeof formats={...formats,"application/pdf":{extension:"pdf",db:"PDF",format:"pdf"}};
// A vector logo travels beside the PNG printed from it: `vector_for` names that PNG in the same signed upload.
export const SVG="image/svg+xml";
export type Upload={id:string;actor:string;mime:string;size:number;key:string;expires:number;vector_for?:string};
const sign=(value:string)=>createHmac("sha256",storageConfig().secret).update(value).digest("base64url");
export function ticket(u:Upload){const raw=Buffer.from(JSON.stringify(u)).toString("base64url");return `${raw}.${sign(raw)}`;}
function verify(value:unknown,actor:string):Upload {
  if(typeof value!=="string"||value.length>2048)throw new DesignError(422,"INVALID_UPLOAD","Invalid upload ticket.");
  const [raw,sig,...rest]=value.split(".");
  if(!raw||!sig||rest.length)throw new DesignError(422,"INVALID_UPLOAD","Invalid upload ticket.");
  const a=Buffer.from(sig),b=Buffer.from(sign(raw));
  if(a.length!==b.length||!timingSafeEqual(a,b))throw new DesignError(422,"INVALID_UPLOAD","Invalid upload ticket.");
  const u=JSON.parse(Buffer.from(raw,"base64url").toString("utf8")) as Upload;
  if(u.actor!==actor||u.expires<Date.now()||!uuid.test(u.id)||!(u.mime===SVG?u.vector_for&&uuid.test(u.vector_for):formats[u.mime]&&!u.vector_for)||u.key!==`design-images/${u.id}.${u.mime===SVG?"svg":formats[u.mime].extension}`)throw new DesignError(422,"INVALID_UPLOAD","Upload expired or belongs to another Customer.");
  return u;
}
export async function scanArtwork(data:Buffer,mime:string) {
  if(!formats[mime]||!data.length||data.length>10485760)throw new DesignError(422,"INVALID_IMAGE","Use PNG/JPEG/WebP up to 10 MiB.");
  try{
    const image=sharp(data,{limitInputPixels:16000000,failOn:"warning"}),meta=await image.metadata();
    if(meta.format!==formats[mime].format||(meta.pages??1)!==1)throw new Error("Invalid image");
    await image.raw().toBuffer();
  }catch{throw new DesignError(422,"INVALID_IMAGE","Image is corrupt, animated, too large or does not match its declared type.");}
}
export async function registerUploads(client:Pick<PoolClient,"query">,actor:string,tickets:unknown,assetIds:string[]) {
  if(!Array.isArray(tickets)||tickets.length>15)throw new DesignError(422,"INVALID_UPLOAD","Submit at most five artworks with their originals and vector files.");
  const uploads=tickets.map(t=>verify(t,actor));
  if(new Set(uploads.map(u=>u.id)).size!==uploads.length||uploads.some(u=>!assetIds.includes(u.vector_for??u.id)||(u.vector_for&&!uploads.some(p=>p.id===u.vector_for&&p.mime==="image/png"))))throw new DesignError(422,"INVALID_UPLOAD","Upload tickets must identify distinct artworks in this design.");
  // Scan everything before inserting Safe metadata in the caller's save transaction.
  for(const u of uploads){const data=await readStorageImage(u.key);if(data.length!==u.size)throw new DesignError(422,"INVALID_IMAGE","Artwork size changed during upload.");if(u.mime!==SVG)await scanArtwork(data,u.mime);else if(data.length>MAX_SVG||!isLogoSvg(data.toString("utf8")))throw new DesignError(422,"INVALID_IMAGE","Use the vector file made in the design tool.");}
  for(const u of uploads.filter(x=>x.mime===SVG))await client.query("insert into app_private.assets(asset_id,owner_user_id,ownership,mime_type,scan_status,storage_key,size_bytes) values($1,$2,'User','SVG','Safe',$3,$4) on conflict(asset_id) do nothing",[u.id,actor,u.key,u.size]);
  for(const u of uploads.filter(x=>x.mime!==SVG))await client.query("insert into app_private.assets(asset_id,owner_user_id,ownership,mime_type,scan_status,storage_key,size_bytes,vector_asset_id) values($1,$2,'User',$3,'Safe',$4,$5,$6) on conflict(asset_id) do nothing",[u.id,actor,formats[u.mime].db,u.key,u.size,uploads.find(v=>v.vector_for===u.id)?.id??null]);
}
