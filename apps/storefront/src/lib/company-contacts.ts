import "server-only";
import {cache} from "react";
import {withCatalogConnection} from "@weavelink/auth/catalog-db";
import {fallbackContacts,readContacts,type Contacts} from "../../../../packages/domain/company-contacts.ts";

export {displayAddress,displayPhone} from "../../../../packages/domain/company-contacts.ts";
// The fallback keeps the page readable when the database is unreachable or has no email key yet.
// cache(): the footer asks twice per page; one request needs one read.
export const companyContacts=cache(async():Promise<Contacts>=>{
  try{return await withCatalogConnection(readContacts);}catch{return fallbackContacts;}
});
