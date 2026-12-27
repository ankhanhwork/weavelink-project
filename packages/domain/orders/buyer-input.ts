import {provinces,wardsOf} from "../address/units.ts";

// S30/S33 buyer, contact and delivery fields: one set of rules for the form and the server.
export const buyerTypes=["BusinessBuyer","Individual"]; // Owner decision 2026-12-17: Reseller Shop is retired for new orders.
export const orderInputKeys=["design_id","order_id","recipient_name","phone","address_line","ward","province","country","size_quantities","buyer_type","buyer_legal_name","buyer_tax_id","billing_address","contact_phone","contact_email","signer_position",
"sample_requested","front_asset_id","back_asset_id","left_asset_id","right_asset_id","logo_asset_ids","replaced_files","material","color","print_method","print_sides","batch","needed_by"];

/** Phone numbers may be typed with spaces, dots, dashes or brackets. */
export const cleanPhone=(v:unknown)=>typeof v==="string"?v.replace(/[\s.()-]/g,""):"";
export const cleanCitizenId=(v:unknown)=>typeof v==="string"?v.replace(/[\s.]/g,""):"";
export const citizenIdOk=(v:string)=>/^\d{12}$/.test(v);
/** Vietnamese tax ID: 10 digits, or 10 digits + "-" + 3 digits for a branch; 13 digits typed together get the dash. */
export const cleanTaxId=(v:unknown)=>{const s=typeof v==="string"?v.replace(/[\s.]/g,""):"";return /^\d{13}$/.test(s)?`${s.slice(0,10)}-${s.slice(10)}`:s;};
export const taxIdOk=(v:string)=>/^\d{10}(-\d{3})?$/.test(v);
export const fullAddress=(b:{address_line?:unknown;ward?:unknown;province?:unknown})=>[b.address_line,b.ward,b.province].map(x=>typeof x==="string"?x.trim():"").filter(Boolean).join(", ");

const textError=(v:unknown,max:number)=>typeof v!=="string"||!v.trim()?"Required.":v.trim().length>max?`Use at most ${max} characters.`:"";
/** Province, ward and street of one address; a ward must belong to its province. */
export function addressErrors(b:{province?:unknown;ward?:unknown;address_line?:unknown}):Record<string,string>{
 const e:Record<string,string>={},province=textError(b.province,100)||(provinces.includes(b.province as string)?"":"Choose one from the list."),ward=textError(b.ward,100)||(province||wardsOf(b.province as string).includes(b.ward as string)?"":"Choose one from the list."),street=textError(b.address_line,250);
 if(province)e.province=province;if(ward)e.ward=ward;if(street)e.address_line=street;
 return e;
}

export function buyerInputErrors(b:Record<string,unknown>):Record<string,string>{
 const e:Record<string,string>={},company=b.buyer_type==="BusinessBuyer";
 const text=(field:string,max:number,required=true)=>{const v=b[field];if(!required&&(v===undefined||v===""))return;const problem=textError(v,max);if(problem)e[field]=problem;};
 const phone=(field:string)=>{if(!cleanPhone(b[field]))e[field]="Required.";else if(!/^\+?\d{8,15}$/.test(cleanPhone(b[field])))e[field]="Use 8–15 digits, optionally starting with +.";};
 if(!buyerTypes.includes(b.buyer_type as string))e.buyer_type="Choose a buyer type.";
 text("buyer_legal_name",200);text("buyer_tax_id",50,company);text("billing_address",250);text("signer_position",100,company);
 if(company&&!e.buyer_tax_id&&!taxIdOk(String(b.buyer_tax_id).trim()))e.buyer_tax_id="Use 10 digits, or 10 digits, a dash and 3 digits for a branch (e.g. 0101234567-001).";
 phone("contact_phone");text("contact_email",254);
 if(!e.contact_email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(b.contact_email).trim()))e.contact_email="Enter a valid email address.";
 Object.assign(e,addressErrors(b));text("recipient_name",100);phone("phone");
 if(b.country!=="VN")e.country="Delivery is available in Vietnam only.";
 return e;
}
