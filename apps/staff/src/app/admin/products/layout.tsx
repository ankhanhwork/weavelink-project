import {headers} from "next/headers";
import {redirect} from "next/navigation";
import {session} from "@weavelink/auth/server";
export default async function ProductAccess({children}:{children:React.ReactNode}) {
  const incoming=await headers();
  const result=await session(new Request("http://localhost/api/auth/session",{headers:{cookie:incoming.get("cookie")??""}}),"Staff");
  if(result.status===401)redirect("/staff/login?return_to=%2Fadmin%2Fproducts");
  if(!result.ok)return <main><h1>Products unavailable</h1><p>Please retry later.</p></main>;
  if((await result.json()).capability!=="SalesAdmin")return <main><h1>Access denied</h1><p>Sales Admin access is required.</p></main>;
  return <main className="admin-products">{children}</main>;
}
