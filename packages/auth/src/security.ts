import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

export type Portal = "Customer" | "Staff";
const prefix = "scrypt$32768$8$3$";
const options = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => scrypt(password, salt, 64, options,
    (error, key) => error ? reject(error) : resolve(key)));
}

export async function hashPassword(password: string): Promise<string> {
  if ([...password].length < 12 || [...password].length > 128) throw new Error("Password length must be 12–128 characters");
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return `${prefix}${salt.toString("hex")}$${key.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  const match = stored?.match(/^scrypt\$32768\$8\$3\$([a-f0-9]{32})\$([a-f0-9]{128})$/);
  // Unknown and legacy synthetic hashes still perform the same expensive KDF.
  const salt = match ? Buffer.from(match[1], "hex") : Buffer.alloc(16);
  const expected = match ? Buffer.from(match[2], "hex") : Buffer.alloc(64);
  const actual = await derive(password, salt);
  return timingSafeEqual(expected, actual) && !!match;
}

export function tokenHash(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

const cookieName = (portal: Portal) => `__Host-weavelink_${portal.toLowerCase()}`;

export function sessionCookie(portal: Portal, token: string): string {
  return `${cookieName(portal)}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${token ? 86400 : 0}`;
}

export function readSessionToken(header: string | null, portal: Portal): string | null {
  const matches = (header ?? "").split(";").map(part => part.trim()).filter(part => part.startsWith(`${cookieName(portal)}=`));
  if (matches.length !== 1) return null;
  const token = matches[0].slice(cookieName(portal).length + 1);
  return /^[a-f0-9]{64}$/.test(token) ? token : null;
}

export function safeReturnTo(value: unknown, portal: Portal): string {
  if(value==="/notifications")return value;
  if(typeof value==="string"&&value.length<=2000&&value.startsWith("/notifications?")&&!/[\\\r\n]/.test(value)){
    const url=new URL(value,"https://return.example.invalid"),back=url.searchParams.get("return_to");
    if(url.pathname==="/notifications"&&!url.hash&&[...url.searchParams.keys()].length===1&&back&&!back.startsWith("/notifications")&&(back==="/"||safeReturnTo(back,portal)===back))return url.pathname+url.search;
  }
  const paths = portal === "Customer" ? ["/", "/catalog", "/orders", "/designs"] : ["/admin/orders", "/admin/products", "/admin/pipeline", "/consultant/pipeline", "/system/configuration", "/system/staff"];
  if(portal==="Staff"&&typeof value==="string"&&value.length<=2000&&!/[\\\r\n]/.test(value)&&value.startsWith("/admin/design-requests")&&!value.startsWith("//")){
    const url=new URL(value,"https://return.example.invalid");
    if(url.origin==="https://return.example.invalid"&&url.pathname==="/admin/design-requests"&&!url.hash&&[...url.searchParams.keys()].every(k=>["request_id","page"].includes(k)&&url.searchParams.getAll(k).length===1)&&
      (!url.searchParams.has("request_id")||/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(url.searchParams.get("request_id")??""))&&
      (!url.searchParams.has("page")||(/^[1-9]\d{0,4}$/.test(url.searchParams.get("page")??"")&&Number(url.searchParams.get("page"))<=10000)))return url.pathname+url.search;
  }
  if(portal==="Customer"&&typeof value==="string"&&value.length<=2000&&!/[\\\r\n]/.test(value)&&value.startsWith("/")&&!value.startsWith("//")){
    const url=new URL(value,"https://return.example.invalid");
    if(url.origin==="https://return.example.invalid"&&url.pathname==="/designs"&&!url.hash){
      const keys=["tab","page","product_id","status"];
      if([...url.searchParams.keys()].every(k=>keys.includes(k)&&url.searchParams.getAll(k).length===1)&&
          (!url.searchParams.has("tab")||["saved","requested"].includes(url.searchParams.get("tab")??""))&&
          (!url.searchParams.has("status")||(url.searchParams.get("tab")==="requested"?["Submitted","UnderReview","FeeProposed","Approved","Assigned","InProgress","Delivered","Cancelled","Rejected"]:["Saved"]).includes(url.searchParams.get("status")??""))&&
        (!url.searchParams.has("page")||(/^[1-9]\d{0,4}$/.test(url.searchParams.get("page")??"")&&Number(url.searchParams.get("page"))<=10000))&&
        (!url.searchParams.has("product_id")||/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(url.searchParams.get("product_id")??"")))return url.pathname+url.search;
    }
    if(url.origin==="https://return.example.invalid"&&!url.hash&&/^\/design-requests\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(url.pathname)){
      if(!url.search)return url.pathname;
      const back=url.searchParams.get("return_to");
      if([...url.searchParams.keys()].length===1&&back&&(back==="/designs"||back.startsWith("/designs?"))&&safeReturnTo(back,portal)===back)return url.pathname+url.search;
    }
    if(url.origin==="https://return.example.invalid"&&!url.hash&&url.pathname==="/design-requests/new"&&[...url.searchParams.keys()].length===1&&url.searchParams.getAll("product_id").length===1&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(url.searchParams.get("product_id")??""))return url.pathname+url.search;
    if(url.origin==="https://return.example.invalid"&&url.pathname==="/designs/new"&&!url.hash){
      const keys=["product_id","design_id","return_to","mode","dialog","asset_id"];
      const mode=url.searchParams.get("mode"),dialog=url.searchParams.get("dialog"),asset=url.searchParams.get("asset_id");
      const removalLink=dialog==="remove-background"&&url.searchParams.has("design_id")&&(mode===null||mode==="design")&&
        /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(asset??"");
      if([...url.searchParams.keys()].every(k=>keys.includes(k)&&url.searchParams.getAll(k).length===1)&&
        /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(url.searchParams.get("product_id")??"")&&
        (mode===null||["design","mockups","try-on"].includes(mode))&&
        ((dialog===null&&asset===null)||removalLink)&&
        (!url.searchParams.has("design_id")||/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(url.searchParams.get("design_id")??""))&&
        (!url.searchParams.has("return_to")||safeReturnTo(url.searchParams.get("return_to"),portal)===url.searchParams.get("return_to")))return url.pathname+url.search;
    }
    if(url.origin==="https://return.example.invalid"&&(url.pathname==="/catalog"||/^\/products\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(url.pathname))){
      const keys=["q","category","scope","size","color","material","min_price","max_price","sort","page","page_size"];
      const hash=new URLSearchParams(url.hash.slice(1));
      if([...url.searchParams].every(([k,v])=>keys.includes(k)&&url.searchParams.getAll(k).length===1&&v.length<=120)&&[...hash].every(([k,v])=>hash.getAll(k).length===1&&((k==="compare"&&v.split(",").length<=4&&v.split(",").every(id=>/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)))||(k==="advisory"&&v==="1"))))return url.pathname+url.search+url.hash;
    }
  }
  return typeof value === "string" && paths.includes(value) ? value : paths[portal === "Customer" ? 1 : 0];
}

export function sameOrigin(value: string | null, expected: string): boolean {
  return value === expected;
}
