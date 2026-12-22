import "server-only";
import {cache} from "react";
import {withCatalogConnection} from "@weavelink/auth/catalog-db";

// S49 public contacts. The fallback keeps the page readable when the database is unreachable or has no email key yet.
export type Contacts={phone:string|null;email:string|null;address:string|null};
const fallback:Contacts={phone:"+84902977756",email:"dongphuc@dony.vn",address:"F5/2B Liên Ấp 2-6, Vĩnh Lộc, Bình Chánh, Ho Chi Minh City"};
// cache(): the footer asks twice per page; one request needs one read.
export const companyContacts=cache(async():Promise<Contacts>=>{
  try{return {...fallback,...(await withCatalogConnection(client=>client.query("select app_private.public_company_contacts() c"))).rows[0]?.c};}catch{return fallback;}
});
/** The stored address is English; only the city name differs in Vietnamese. */
export const displayAddress=(address:string,lang:"en"|"vi")=>lang==="vi"?address.replace("Ho Chi Minh City","TP. Hồ Chí Minh"):address;
/** +84901893234 → 090 189 3234 (Vietnamese mobile grouping); other numbers are shown as stored. */
export const displayPhone=(phone:string)=>{const local=phone.replace(/^\+84/,"0");return /^0\d{9}$/.test(local)?`${local.slice(0,3)} ${local.slice(3,6)} ${local.slice(6)}`:phone;};
