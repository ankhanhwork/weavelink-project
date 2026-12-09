import {ProductError} from "./product-input.ts";
export const priceKeys=["tee","shirt","jacket","ppe_top","ppe_set","trousers","headwear"] as const;
export type CategoryInput={action:"create"|"update";code:string;parent_code:string|null;name_vi:string;name_en:string;sort_order:number;compare_group:string|null;price_key:string|null};
// Mirrors the database checks so Staff sees a field message instead of a generic failure.
export function categoryInput(value:unknown):CategoryInput{
  const bad=(field:string,message:string):never=>{throw new ProductError(422,"INVALID_CATEGORY",message,{[field]:message});};
  if(!value||typeof value!=="object"||Array.isArray(value))bad("category","Send one category.");
  const b=value as Record<string,unknown>;
  for(const k of Object.keys(b))if(!["action","code","parent_code","name_vi","name_en","sort_order","compare_group","price_key"].includes(k))bad(k,"Unsupported field.");
  if(b.action!=="create"&&b.action!=="update")bad("action","Choose create or update.");
  if(typeof b.code!=="string"||!/^[a-z][a-z0-9_]{1,39}$/.test(b.code))bad("code","Use 2–40 lowercase letters, digits or underscores, starting with a letter.");
  const text=(k:string)=>{const v=b[k];if(typeof v!=="string"||!v.trim()||Array.from(v.trim()).length>120)bad(k,"Enter 1–120 characters.");return (v as string).trim();};
  const opt=(k:string)=>b[k]===undefined||b[k]===null||b[k]===""?null:b[k];
  const parent=opt("parent_code"),group=opt("compare_group"),price=opt("price_key");
  if(parent!==null&&typeof parent!=="string")bad("parent_code","Choose a parent category.");
  if(typeof b.sort_order!=="number"||!Number.isSafeInteger(b.sort_order)||b.sort_order<0||b.sort_order>999)bad("sort_order","Use a whole number from 0 to 999.");
  if(price!==null&&!priceKeys.includes(price as typeof priceKeys[number]))bad("price_key","Choose a reference price group.");
  if(group!==null&&typeof group!=="string")bad("compare_group","Choose a compare group.");
  if(b.action==="create"&&(parent===null)!==(group===null))bad("compare_group",parent===null?"A top-level category has no compare group.":"A sub-category needs a compare group.");
  if(parent===null&&price!==null)bad("price_key","A top-level category has no reference price group.");
  return {action:b.action as CategoryInput["action"],code:b.code as string,parent_code:parent as string|null,name_vi:text("name_vi"),name_en:text("name_en"),sort_order:b.sort_order as number,compare_group:group as string|null,price_key:price as string|null};
}
