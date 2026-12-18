import {provinces,wardsOf} from "../address/units.ts";

// S30/S33 buyer, contact and delivery fields: one set of rules for the form and the server.
export const buyerTypes=["BusinessBuyer","Individual"]; // Owner decision 2026-12-17: Reseller Shop is retired for new orders.
export const orderInputKeys=["design_id","order_id","recipient_name","phone","address_line","ward","province","country","size_quantities","buyer_type","buyer_legal_name","buyer_tax_id","billing_address","contact_phone","contact_email","signer_position","sample_requested"];
/** Phone numbers may be typed with spaces, dots, dashes or brackets. */
export const cleanPhone=(v:unknown)=>typeof v==="string"?v.replace(/[\s.()-]/g,""):"";
export const cleanCitizenId=(v:unknown)=>typeof v==="string"?v.replace(/[\s.]/g,""):"";
export const citizenIdOk=(v:string)=>/^\d{12}$/.test(v);
export const fullAddress=(b:{address_line?:unknown;ward?:unknown;province?:unknown})=>[b.address_line,b.ward,b.province].map(x=>typeof x==="string"?x.trim():"").filter(Boolean).join(", ");

export function buyerInputErrors(b:Record<string,unknown>):Record<string,string>{
 const e:Record<string,string>={},company=b.buyer_type==="BusinessBuyer";
 const text=(field:string,max:number,required=true)=>{const v=b[field];if(v===undefined&&!required)return;if(typeof v!=="string"||(required&&!v.trim()))e[field]="Required.";else if(v.trim().length>max)e[field]=`Use at most ${max} characters.`;};
 const phone=(field:string)=>{if(!cleanPhone(b[field]))e[field]="Required.";else if(!/^\+?\d{8,15}$/.test(cleanPhone(b[field])))e[field]="Use 8–15 digits, optionally starting with +.";};
 if(!buyerTypes.includes(b.buyer_type as string))e.buyer_type="Choose a buyer type.";
 text("buyer_legal_name",200);text("buyer_tax_id",50,company);text("billing_address",250);text("signer_position",100,company);
 phone("contact_phone");text("contact_email",254);
 if(!e.contact_email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(b.contact_email).trim()))e.contact_email="Enter a valid email address.";
 text("province",100);if(!e.province&&!provinces.includes(b.province as string))e.province="Choose one from the list.";
 text("ward",100);if(!e.ward&&!e.province&&!wardsOf(b.province as string).includes(b.ward as string))e.ward="Choose one from the list.";
 text("address_line",250);text("recipient_name",100);phone("phone");
 if(b.country!=="VN")e.country="Delivery is available in Vietnam only.";
 return e;
}
