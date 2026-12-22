import {redirect} from "next/navigation";
import {session} from "@weavelink/auth/server";
import {staffPageRequest} from "../../../lib/staff-page-access";
export default async function ProductAccess({children}:{children:React.ReactNode}) {
  const result=await session(await staffPageRequest("/api/auth/session"),"Staff");
  if(result.status===401)redirect("/staff/login?return_to=%2Fconsultant%2Fproducts");
  if(!result.ok)return <main><h1>Products unavailable</h1><p>Please retry later.</p></main>;
  if(!["Sales","SalesAdmin"].includes((await result.json()).capability))return <main><h1>Access denied</h1><p>Sales access is required.</p></main>;
  return <main className="admin-products">{children}</main>;
}
