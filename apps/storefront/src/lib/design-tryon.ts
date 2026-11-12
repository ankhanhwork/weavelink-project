import "server-only";
import {headers} from "@weavelink/auth/server";
import {designFailure,designOrigin,designOwner} from "./design-server.ts";
import {reserveAiCall,releaseAiCall} from "./copilot-budget.ts";
import {DesignError} from "../../../../packages/domain/design/model.ts";

const MAX_BODY=4400000,MAX_PERSON=3145728,MAX_GARMENT=1048576,MAX_OUTPUT=10485760;
const png=(b:Buffer)=>b.length>24&&b.subarray(0,8).toString("hex")==="89504e470d0a1a0a";
const jpeg=(b:Buffer)=>b.length>3&&b.subarray(0,3).toString("hex")==="ffd8ff";
const unavailable=()=>new DesignError(503,"TRYON_UNAVAILABLE","Personal try-on is unavailable. Synthetic presets and your design remain usable.");

async function readJson(request:Request){
  if(request.headers.get("content-type")!=="application/json"||!request.body)throw new DesignError(415,"JSON_REQUIRED","Send the prepared try-on request.");
  const reader=request.body.getReader(),parts:Uint8Array[]=[];let size=0;
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>MAX_BODY){await reader.cancel();throw new DesignError(413,"IMAGE_TOO_LARGE","The prepared images are too large.");}parts.push(value);}
  try{return JSON.parse(Buffer.concat(parts).toString("utf8")) as Record<string,unknown>;}catch{throw new DesignError(400,"INVALID_REQUEST","Send a valid try-on request.");}
}
function image(value:unknown,limit:number){
  if(typeof value!=="string"||!value.length||value.length>Math.ceil(limit*4/3)+4||!/^[A-Za-z0-9+/]*={0,2}$/.test(value))throw new DesignError(422,"INVALID_IMAGE","Use the prepared photo and garment images.");
  const bytes=Buffer.from(value,"base64");if(bytes.length>limit)throw new DesignError(413,"IMAGE_TOO_LARGE","The prepared images are too large.");return bytes;
}

/** S23 / MFG-05 FR-016: consent-gated, session-only personal try-on. Nothing is stored or logged; off unless explicitly enabled. */
export async function tryOn(request:Request){
  try{
    designOrigin(request);
    if(process.env.MFG05_TRYON_ENABLED!=="true")throw unavailable();
    const actor=await designOwner(request,async(_client,id)=>id);
    const body=await readJson(request);
    if(Object.keys(body).some(k=>!["consent","revision","person_base64","garment_base64"].includes(k)))throw new DesignError(422,"INVALID_REQUEST","Unexpected try-on fields.");
    // Consent is enforced on the server too: an unchecked box never reaches the provider.
    if(body.consent!==true)throw new DesignError(422,"CONSENT_REQUIRED","Confirm consent for this photo before trying it on.");
    if(!Number.isInteger(body.revision)||Number(body.revision)<0)throw new DesignError(422,"INVALID_REVISION","Reload the design and try again.");
    const person=image(body.person_base64,MAX_PERSON),garment=image(body.garment_base64,MAX_GARMENT);
    if(!(png(person)||jpeg(person))||!png(garment))throw new DesignError(422,"INVALID_IMAGE","Use a PNG or JPEG photo.");
    const endpoint=process.env.MFG05_TRYON_URL,secret=process.env.MFG05_TRYON_SECRET;
    if(!endpoint||!secret)throw unavailable();
    // One running try-on per customer and a small per-customer allowance, inside a global allowance.
    const own=await reserveAiCall(`${endpoint}#${actor}`,process.env.MFG05_TRYON_PER_CUSTOMER_BUDGET??"0",130,1);
    if(!own)throw new DesignError(429,"TRYON_LIMIT","Your try-on allowance is used up or a try-on is already running.");
    try{
      const all=await reserveAiCall(endpoint,process.env.MFG05_TRYON_REQUEST_BUDGET??"0",130,2);
      if(!all)throw new DesignError(429,"TRYON_LIMIT","Try-on is busy or its allowance is used up. Use the synthetic presets or try later.");
      try{
        const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json","X-WeaveLink-Secret":secret},
          body:JSON.stringify({contract_version:1,consent:true,person_base64:person.toString("base64"),garment_base64:garment.toString("base64")}),signal:AbortSignal.timeout(125000),redirect:"error",cache:"no-store"});
        const out=response.ok?await response.json().catch(()=>null):null;
        const result=typeof out?.image_base64==="string"?Buffer.from(out.image_base64,"base64"):null;
        if(out?.contract_version!==1||!result||result.length>MAX_OUTPUT||!png(result))throw new DesignError(503,"TRYON_FAILED","Try-on failed. Your design is unchanged; you can retry or use the synthetic presets.");
        return new Response(new Uint8Array(result),{headers:{...headers,"Content-Type":"image/png","X-Design-Revision":String(body.revision),"X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; sandbox"}});
      }finally{await releaseAiCall(all);}
    }finally{await releaseAiCall(own);}
  }catch(error){
    return designFailure(error instanceof DesignError?error:new DesignError(503,"TRYON_FAILED","Try-on failed. Your design is unchanged; you can retry or use the synthetic presets."));
  }
}
