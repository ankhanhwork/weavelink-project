import "server-only";
import { createHash } from "node:crypto";

export type Portal = "Customer" | "Staff";
export function staffHome(role: unknown) {
  if (role === "Sales") return "/consultant/pipeline";
  if (role === "SalesAdmin") return "/admin/pipeline";
  if (role === "SystemAdmin") return "/system/staff";
  return "/staff/login";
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
  if(portal==="Staff"&&(value==="/profile"||value==="/profile/change-password"))return value;
  if(portal==="Staff"&&(value==="/system/staff/new"||value==="/system/customers"))return value;
  if(portal==="Staff"&&typeof value==="string"&&/^\/api\/notifications\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\/open$/i.test(value))return value;
  if(typeof value==="string"&&value.length<=2000&&value.startsWith("/notifications?")&&!/[\\\r\n]/.test(value)){
    const url=new URL(value,"https://return.example.invalid"),back=url.searchParams.get("return_to");
    if(url.pathname==="/notifications"&&!url.hash&&[...url.searchParams.keys()].length===1&&back&&!back.startsWith("/notifications")&&(back==="/"||safeReturnTo(back,portal)===back))return url.pathname+url.search;
  }
  // Staff plan 1.6: an expired session returns to the same pipeline lead or design workspace (allowlisted keys, UUID values).
  if(portal==="Staff"&&typeof value==="string"&&value.length<=2000&&!/[\\\r\n]/.test(value)&&value.startsWith("/")&&!value.startsWith("//")){
    const url=new URL(value,"https://return.example.invalid"),q=url.searchParams,keys=[...q.keys()],uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
    const once=(allowed:string[])=>keys.every(k=>allowed.includes(k)&&q.getAll(k).length===1);
    const back=q.get("return"),backOk=!q.has("return")||(!!back&&/^\/(admin|consultant)\/pipeline(?:\/case\/[^/?#]+)?(\?|$)/.test(back)&&safeReturnTo(back,portal)===back);
    const caseRoute=url.pathname.match(/^\/(admin|consultant)\/pipeline(?:\/case\/([^/]+))?$/);
    const caseParams=["model","view","lead","case","order","page","q","order_status","product","from","to","stage","period","owner","awaiting","due_missing"];
    const pipelineOk=!!caseRoute&&(!caseRoute[2]||uuid.test(caseRoute[2]))&&once(caseParams)
      &&["lead","case","order","owner"].every(key=>!q.has(key)||uuid.test(q.get(key)??""))
      &&["awaiting","due_missing"].every(key=>!q.has(key)||q.get(key)==="1")
      &&(!q.has("model")||["b2b","b2b2c","b2c","unclassified","BusinessBuyer","ResellerShop","Individual","Unclassified"].includes(q.get("model")??""))
      &&(!q.has("view")||["board","list"].includes(q.get("view")??""))
      &&(!q.has("page")||/^[1-9]\d{0,4}$/.test(q.get("page")??""))
      &&["from","to"].every(key=>!q.has(key)||/^\d{4}-\d{2}-\d{2}$/.test(q.get(key)??""))
      &&(!q.has("period")||["today","all","custom"].includes(q.get("period")??""))
      &&["q","product","stage"].every(key=>(q.get(key)?.length??0)<=200)
      &&(q.get("order_status")?.length??0)<=400;
    if(url.origin==="https://return.example.invalid"&&!url.hash&&(
      pipelineOk||
      (/^\/consultant\/design-workspace\/[a-f0-9-]{36}$/i.test(url.pathname)&&uuid.test(url.pathname.slice("/consultant/design-workspace/".length))&&once(["return"])&&backOk)||
      (url.pathname==="/consultant/design-workspace/new"&&once(["lead","request_id","return"])&&uuid.test(q.get("lead")??"")&&(!q.has("request_id")||uuid.test(q.get("request_id")??""))&&backOk)))return url.pathname+url.search;
  }
  const paths = portal === "Customer" ? ["/", "/catalog", "/orders", "/designs"] : ["/admin/orders", "/admin/products", "/admin/pipeline", "/consultant/pipeline", "/consultant/products", "/system/configuration", "/system/staff"];
  // S05 #5: the order screens send guests to sign in with these exact shapes; each key once, UUID values only.
  if(portal==="Customer"&&typeof value==="string"&&value.length<=2000&&/^\/orders\//.test(value)&&!/[\\\r\n#]/.test(value)){
    const url=new URL(value,"https://return.example.invalid"),id=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i,p=url.searchParams,keys=[...p.keys()];
    const only=(required:string[],optional:string[]=[])=>required.every(k=>p.getAll(k).length===1)&&keys.every(k=>(required.includes(k)||optional.includes(k))&&p.getAll(k).length===1);
    const ok=url.origin==="https://return.example.invalid"&&(
      (/^\/orders\/[a-f0-9-]{36}$/i.test(url.pathname)&&id.test(url.pathname.slice(8))&&!keys.length)||
      (/^\/orders\/[a-f0-9-]{36}\/payment$/i.test(url.pathname)&&id.test(url.pathname.slice(8,44))&&only(["purpose"])&&["DEPOSIT","BALANCE"].includes(p.get("purpose")??""))||
      (url.pathname==="/orders/new"&&only(["design_id"],["order_id"])&&id.test(p.get("design_id")??"")&&(!p.has("order_id")||id.test(p.get("order_id")??"")))||
      (url.pathname==="/orders/summary"&&only(["quote_id"])&&id.test(p.get("quote_id")??""))||
      (url.pathname==="/orders/merge"&&only(["quote_id"],["design_id"])&&id.test(p.get("quote_id")??"")&&(!p.get("design_id")||id.test(p.get("design_id")??""))));
    if(ok)return url.pathname+url.search;
  }
  if(portal==="Staff"&&typeof value==="string"&&value.length<=2000&&!/[\\\r\n]/.test(value)&&value.startsWith("/admin/design-requests")&&!value.startsWith("//")){
    const url=new URL(value,"https://return.example.invalid");
    if(url.origin==="https://return.example.invalid"&&url.pathname==="/admin/design-requests"&&!url.hash&&[...url.searchParams.keys()].every(k=>["request_id","page"].includes(k)&&url.searchParams.getAll(k).length===1)&&
      (!url.searchParams.has("request_id")||/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(url.searchParams.get("request_id")??""))&&
      (!url.searchParams.has("page")||(/^[1-9]\d{0,4}$/.test(url.searchParams.get("page")??"")&&Number(url.searchParams.get("page"))<=10000)))return url.pathname+url.search;
  }
  if(portal==="Customer"&&typeof value==="string"&&value.length<=2000&&!/[\\\r\n]/.test(value)&&value.startsWith("/")&&!value.startsWith("//")){
    const url=new URL(value,"https://return.example.invalid");
    if(url.origin==="https://return.example.invalid"&&url.pathname==="/designs"&&!url.hash){
      const keys=["tab","page","page_size","product_id","status"];
      if([...url.searchParams.keys()].every(k=>keys.includes(k)&&url.searchParams.getAll(k).length===1)&&
          (!url.searchParams.has("tab")||["saved","requested"].includes(url.searchParams.get("tab")??""))&&
          (!url.searchParams.has("status")||(url.searchParams.get("tab")==="requested"?["Submitted","UnderReview","FeeProposed","Approved","Assigned","InProgress","Delivered","Cancelled","Rejected"]:["Ready","Updated","Unavailable"]).includes(url.searchParams.get("status")??""))&&
        (!url.searchParams.has("page")||(/^[1-9]\d{0,4}$/.test(url.searchParams.get("page")??"")&&Number(url.searchParams.get("page"))<=10000))&&
        (!url.searchParams.has("page_size")||(url.searchParams.get("tab")!=="requested"&&["10","20","50"].includes(url.searchParams.get("page_size")??"")))&&
        (!url.searchParams.has("product_id")||/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(url.searchParams.get("product_id")??"")))return url.pathname+url.search;
    }
    if(url.origin==="https://return.example.invalid"&&!url.hash&&/^\/design-requests\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(url.pathname)){
      if(!url.search)return url.pathname;
      const back=url.searchParams.get("return_to");
      if([...url.searchParams.keys()].length===1&&back&&(back==="/designs"||back.startsWith("/designs?"))&&safeReturnTo(back,portal)===back)return url.pathname+url.search;
    }
    if(url.origin==="https://return.example.invalid"&&!url.hash&&url.pathname==="/design-requests/new"&&[...url.searchParams.keys()].length===1&&url.searchParams.getAll("product_id").length===1&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(url.searchParams.get("product_id")??""))return url.pathname+url.search;
    if(url.origin==="https://return.example.invalid"&&url.pathname==="/designs/new"&&!url.hash){
      const keys=["product_id","design_id","return_to","mode","dialog","asset_id","material","color"];
      const mode=url.searchParams.get("mode"),dialog=url.searchParams.get("dialog"),asset=url.searchParams.get("asset_id");
      const removalLink=dialog==="remove-background"&&url.searchParams.has("design_id")&&(mode===null||mode==="design")&&
        /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(asset??"");
      if([...url.searchParams.keys()].every(k=>keys.includes(k)&&url.searchParams.getAll(k).length===1)&&
        /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(url.searchParams.get("product_id")??"")&&
        (mode===null||["design","mockups","try-on"].includes(mode))&&
        ["material","color"].every(k=>(url.searchParams.get(k)?.length??0)<=120)&&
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
