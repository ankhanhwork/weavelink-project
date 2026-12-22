import "server-only";
import {randomUUID} from "node:crypto";
import {formats,registerUploads,SVG,ticket} from "./design-upload.ts";
import type {Upload} from "./design-upload.ts";
import {storageConfig,storageRequest,readStorageImage} from "@weavelink/auth/storage";
import {headers} from "@weavelink/auth/server";
import {designBody,designFailure,designOrigin,designOwner} from "./design-server.ts";
import {DesignError,object,uuid} from "../../../../packages/domain/design/model.ts";
import {MAX_SVG} from "../../../../packages/domain/design/vector.ts";
export async function designImages(request:Request) {
  try{
    designOrigin(request);
    return await designOwner(request,async(client,actor)=>{
      const body=object(await designBody(request),["action","files","tickets"]);
      if(body.action==="start"){
        if(body.tickets!==undefined||!Array.isArray(body.files)||body.files.length<1||body.files.length>10||body.files.filter(f=>f?.mime!==SVG).length>5)throw new DesignError(422,"INVALID_UPLOAD","Choose 1–5 artworks.");
        const list=body.files,ids=list.map(()=>randomUUID());
        const uploads:Upload[]=list.map((value,i)=>{
          const f=object(value,["mime","size","vector_for"]),id=ids[i],expires=Date.now()+30*60*1000;
          if(f.mime===SVG){
            // Only the PNG made from it, sent in the same request, can carry a vector file.
            if(!Number.isInteger(f.size)||Number(f.size)<1||Number(f.size)>MAX_SVG||!Number.isInteger(f.vector_for)||list[Number(f.vector_for)]?.mime!=="image/png"||list.some((x,j)=>j!==i&&x?.vector_for===f.vector_for))throw new DesignError(422,"INVALID_IMAGE","Use the vector file made in the design tool.");
            return {id,actor,mime:SVG,size:f.size as number,key:`design-images/${id}.svg`,expires,vector_for:ids[Number(f.vector_for)]};
          }
          if(f.vector_for!==undefined||typeof f.mime!=="string"||!formats[f.mime]||!Number.isInteger(f.size)||Number(f.size)<1||Number(f.size)>10485760)throw new DesignError(422,"INVALID_IMAGE","Use PNG/JPEG/WebP up to 10 MiB each.");
          return {id,actor,mime:f.mime,size:f.size as number,key:`design-images/${id}.${formats[f.mime].extension}`,expires};
        });
        const result=[];
        for(const u of uploads){
          const response=await storageRequest(`/object/upload/sign/${u.key}`,{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"});
          if(!response.ok)throw new Error("Storage signing unavailable");
          const signed=await response.json();
          if(typeof signed.url!=="string"||!signed.url.startsWith("/object/upload/sign/"))throw new Error("Invalid signed URL");
          const url=new URL(`${storageConfig().origin}/storage/v1${signed.url}`);
          if(url.origin!==storageConfig().origin||!url.pathname.endsWith(`/object/upload/sign/${u.key}`))throw new Error("Invalid signed URL");
          result.push({id:u.id,url:url.toString(),ticket:ticket(u)});
        }
        return Response.json({uploads:result},{headers});
      }
      // Order captures are not part of a design save, so they are scanned and registered here.
      if(body.action==="finish"){
        const ids=body.files;
        if(!Array.isArray(ids)||ids.length<1||ids.length>5||ids.some(x=>typeof x!=="string"||!uuid.test(x)))throw new DesignError(422,"INVALID_UPLOAD","Name the uploaded images.");
        await registerUploads(client,actor,body.tickets,ids as string[]);
        return Response.json({asset_ids:ids},{headers});
      }
      throw new DesignError(422,"INVALID_UPLOAD","Scan and register uploaded artwork through the immutable design save.");
    });
  }catch(error){return designFailure(error);}
}
export async function designImage(request:Request,id:string) {
  try{
    if(!uuid.test(id))throw new DesignError(404,"NOT_FOUND","Artwork not found.");
    const asset=await designOwner(request,async(client,actor)=>(await client.query("select storage_key,size_bytes,mime_type from app_private.assets where asset_id=$1 and owner_user_id=$2 and ownership='User' and scan_status='Safe' and mime_type in ('PNG','JPEG','WebP')",[id,actor])).rows[0]);
    if(!asset)throw new DesignError(404,"NOT_FOUND","Artwork not found.");
    const data=await readStorageImage(asset.storage_key);
    if(data.length!==Number(asset.size_bytes))throw new Error("Stored artwork size mismatch");
    return new Response(new Uint8Array(data),{headers:{...headers,"Content-Type":Object.keys(formats).find(m=>formats[m].db===asset.mime_type)!,"X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; sandbox"}});
  }catch(error){return designFailure(error);}
}
