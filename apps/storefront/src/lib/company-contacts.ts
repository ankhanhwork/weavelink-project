import "server-only";
import {cache} from "react";
import {withCatalogConnection} from "@weavelink/auth/catalog-db";

// S49 public contacts. The fallback is configuration version 1, so the page still renders if the database is unreachable.
export type Contacts={phone:string|null;address:string|null};
const fallback:Contacts={phone:"+84901893234",address:"C2/1F Quách Điêu, Vĩnh Lộc A, Bình Chánh, Ho Chi Minh City"};
// cache(): the footer asks twice per page; one request needs one read.
export const companyContacts=cache(async():Promise<Contacts>=>{
  try{return (await withCatalogConnection(client=>client.query("select app_private.public_company_contacts() c"))).rows[0]?.c??fallback;}catch{return fallback;}
});
/** +84901893234 → 090 189 3234 (Vietnamese mobile grouping); other numbers are shown as stored. */
export const displayPhone=(phone:string)=>{const local=phone.replace(/^\+84/,"0");return /^0\d{9}$/.test(local)?`${local.slice(0,3)} ${local.slice(3,6)} ${local.slice(6)}`:phone;};
