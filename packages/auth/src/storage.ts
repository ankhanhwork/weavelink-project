import "server-only";
export function storageConfig() {
  const origin=process.env.SUPABASE_STORAGE_URL,secret=process.env.SUPABASE_STORAGE_SECRET;
  if(!origin||!secret)throw new Error("Storage not configured");
  const url=new URL(origin);if(url.protocol!=="https:"||url.origin!==origin||!url.hostname.endsWith(".supabase.co"))throw new Error("Invalid Storage origin");
  return {origin,secret};
}
export async function storageRequest(path:string,init:RequestInit={}) {
  const {origin,secret}=storageConfig();
  const requestHeaders=new Headers(init.headers);requestHeaders.set("apikey",secret);
  if(secret.startsWith("sb_secret_"))requestHeaders.delete("Authorization");else requestHeaders.set("Authorization",`Bearer ${secret}`);
  return fetch(`${origin}/storage/v1${path}`,{...init,headers:requestHeaders,signal:AbortSignal.timeout(15000),redirect:"error",cache:"no-store"});
}
export async function readStorageImage(key:string) {
  if(!/^(product-images\/[a-f0-9-]{36}\.(png|jpg|webp)|design-images\/[a-f0-9-]{36}\.(png|jpg|webp|pdf|svg))$/.test(key))throw new Error("Invalid object key");
  const response=await storageRequest(`/object/authenticated/${key}`);
  if(!response.ok||!response.body)throw new Error("Object unavailable");
  const parts:Uint8Array[]=[];let length=0;const reader=response.body.getReader();
  try{for(;;){const r=await reader.read();if(r.done)break;length+=r.value.length;if(length>10485760){await reader.cancel();throw new Error("Image too large");}parts.push(r.value);}}finally{reader.releaseLock();}
  return Buffer.concat(parts);
}
/** A logo SVG for Staff: always a sandboxed download, never rendered as a page. */
export async function vectorDownload(key:string,size:number|string){
  const data=await readStorageImage(key);if(!key.endsWith(".svg")||data.length!==Number(size))throw new Error("Stored vector mismatch");
  return new Response(new Uint8Array(data),{headers:{"Content-Type":"image/svg+xml","Content-Disposition":'attachment; filename="weavelink-logo.svg"',"X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; sandbox","Cache-Control":"private, no-store"}});
}
const contractKey=/^contracts\/[a-f0-9-]{36}\/[a-f0-9-]{36}\.pdf$/i;
export async function writeContractPdf(key:string,data:Buffer){if(!contractKey.test(key)||data.length<8||data.length>10485760||!data.subarray(0,5).equals(Buffer.from("%PDF-")))throw new Error("Invalid contract PDF");const path=key.slice("contracts/".length),r=await storageRequest(`/object/contracts/${path}`,{method:"POST",headers:{"Content-Type":"application/pdf","x-upsert":"false"},body:new Uint8Array(data)});if(!r.ok)throw new Error("Contract PDF storage failed");}
export async function deleteContractPdf(key:string){if(!contractKey.test(key))throw new Error("Invalid contract PDF key");const r=await storageRequest(`/object/contracts/${key.slice("contracts/".length)}`,{method:"DELETE"});if(!r.ok&&r.status!==404)throw new Error("Contract PDF cleanup failed");}
export async function readContractPdf(key:string){if(!contractKey.test(key))throw new Error("Invalid contract PDF key");const r=await storageRequest(`/object/authenticated/${key}`);if(!r.ok||!r.body)throw new Error("Contract PDF unavailable");const data=Buffer.from(await r.arrayBuffer());if(data.length>10485760||!data.subarray(0,5).equals(Buffer.from("%PDF-")))throw new Error("Invalid stored contract PDF");return data;}
export async function signedContractPdfUrl(key:string){if(!contractKey.test(key))throw new Error("Invalid contract PDF key");const r=await storageRequest(`/object/sign/${key}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({expiresIn:300,download:"WeaveLink-contract.pdf"})});if(!r.ok)throw new Error("Contract PDF link unavailable");const result=await r.json() as {signedURL?:unknown};if(typeof result.signedURL!=="string"||!result.signedURL.startsWith("/object/sign/"))throw new Error("Invalid signed contract URL");const {origin}=storageConfig(),url=new URL(`/storage/v1${result.signedURL}`,origin);if(url.origin!==origin||!url.pathname.startsWith("/storage/v1/object/sign/contracts/"))throw new Error("Invalid signed contract URL");return url.toString();}
