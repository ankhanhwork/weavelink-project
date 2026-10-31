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
  if(!/^(product-images|design-images)\/[a-f0-9-]{36}\.(png|jpg|webp)$/.test(key))throw new Error("Invalid object key");
  const response=await storageRequest(`/object/authenticated/${key}`);
  if(!response.ok||!response.body)throw new Error("Object unavailable");
  const parts:Uint8Array[]=[];let length=0;const reader=response.body.getReader();
  try{for(;;){const r=await reader.read();if(r.done)break;length+=r.value.length;if(length>10485760){await reader.cancel();throw new Error("Image too large");}parts.push(r.value);}}finally{reader.releaseLock();}
  return Buffer.concat(parts);
}
