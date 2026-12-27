import type {PoolClient} from "pg";

// S49 public contacts, shared by the Storefront pages, the contract PDF and the order emails so all show the same company details.
export type Contacts={phone:string|null;email:string|null;address:string|null};
/** Used when a field has never been configured, or by pages that must stay readable without the database. */
export const fallbackContacts:Contacts={phone:"+84902977756",email:"dongphuc@dony.vn",address:"F5/2B Liên Ấp 2-6, Vĩnh Lộc, Bình Chánh, Ho Chi Minh City"};
export const readContacts=async(client:PoolClient):Promise<Contacts>=>({...fallbackContacts,...(await client.query("select app_private.public_company_contacts() c")).rows[0]?.c});
/** The stored address is English; only the city name differs in Vietnamese. */
export const displayAddress=(address:string,lang:"en"|"vi")=>lang==="vi"?address.replace("Ho Chi Minh City","TP. Hồ Chí Minh"):address;
/** +84901893234 → 090 189 3234 (Vietnamese mobile grouping); other numbers are shown as stored. */
export const displayPhone=(phone:string)=>{const local=phone.replace(/^\+84/,"0");return /^0\d{9}$/.test(local)?`${local.slice(0,3)} ${local.slice(3,6)} ${local.slice(6)}`:phone;};
