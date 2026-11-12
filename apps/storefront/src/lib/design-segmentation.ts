import "server-only";
import {headers} from "@weavelink/auth/server";
import {designFailure,designOrigin,designOwner} from "./design-server.ts";
import {reserveAiCall,releaseAiCall} from "./copilot-budget.ts";
import {DesignError} from "../../../../packages/domain/design/model.ts";

const MAX_INPUT=4194304,MAX_OUTPUT=10485760,SIZES=["1024x1024","1536x1024","1024x1536"];
const png=(bytes:Uint8Array)=>bytes.length>24&&Buffer.from(bytes.subarray(0,8)).toString("hex")==="89504e470d0a1a0a";
const pngSize=(bytes:Uint8Array)=>{const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);return `${view.getUint32(16)}x${view.getUint32(20)}`;};

async function readImage(request:Request){
  if(request.headers.get("content-type")!=="image/png"||!request.body)throw new DesignError(415,"PNG_REQUIRED","Send the prepared PNG.");
  const reader=request.body.getReader(),parts:Uint8Array[]=[];let size=0;
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>MAX_INPUT){await reader.cancel();throw new DesignError(413,"IMAGE_TOO_LARGE","The prepared image exceeds 4 MiB.");}parts.push(value);}
  const bytes=new Uint8Array(size);let offset=0;for(const p of parts){bytes.set(p,offset);offset+=p.length;}
  if(!png(bytes)||!SIZES.includes(pngSize(bytes)))throw new DesignError(422,"INVALID_IMAGE","Use a PNG prepared at a supported size.");
  return bytes;
}

/** S21 subject segmentation: one Customer-owned, bounded, transient provider call; nothing is stored or saved. */
export async function segmentArtwork(request:Request){
  try{
    designOrigin(request);
    await designOwner(request,async()=>undefined);
    const image=await readImage(request);
    const endpoint=process.env.MFG05_SEGMENT_URL,secret=process.env.MFG05_SEGMENT_SECRET;
    if(!endpoint||!secret)throw new DesignError(503,"SEGMENTATION_UNAVAILABLE","Subject segmentation is unavailable. Use Solid background instead.");
    const reservation=await reserveAiCall(endpoint,process.env.MFG05_SEGMENT_REQUEST_BUDGET??"0",100);
    if(!reservation)throw new DesignError(429,"SEGMENTATION_LIMIT","Subject segmentation allowance is used up or busy. Use Solid background or try again later.");
    try{
      const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json","X-WeaveLink-Secret":secret},
        body:JSON.stringify({contract_version:1,size:pngSize(image),image_base64:Buffer.from(image).toString("base64")}),signal:AbortSignal.timeout(95000),redirect:"error",cache:"no-store"});
      const body=response.ok?await response.json().catch(()=>null):null;
      const output=typeof body?.image_base64==="string"?new Uint8Array(Buffer.from(body.image_base64,"base64")):null;
      if(body?.contract_version!==1||!output||output.length>MAX_OUTPUT||!png(output)||pngSize(output)!==pngSize(image))
        throw new DesignError(503,"SEGMENTATION_UNAVAILABLE","Subject segmentation failed. Your draft is unchanged; retry or use Solid background.");
      return new Response(output,{headers:{...headers,"Content-Type":"image/png","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; sandbox"}});
    }finally{await releaseAiCall(reservation);}
  }catch(error){
    if(error instanceof DesignError)return designFailure(error);
    return designFailure(new DesignError(503,"SEGMENTATION_UNAVAILABLE","Subject segmentation failed. Your draft is unchanged; retry or use Solid background."));
  }
}
