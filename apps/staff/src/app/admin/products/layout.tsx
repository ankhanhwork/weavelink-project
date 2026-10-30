import {headers} from "next/headers";
import {redirect} from "next/navigation";
import {session} from "@weavelink/auth/server";
export default async function ProductAccess({children}:{children:React.ReactNode}) {
  const incoming=await headers();
  const result=await session(new Request("http://localhost/api/auth/session",{headers:{cookie:incoming.get("cookie")??""}}),"Staff");
  if(result.status===401)redirect("/staff/login?return_to=%2Fadmin%2Fproducts");
  if(!result.ok)return <main><h1>Products unavailable</h1><p>Please retry later.</p></main>;
  if((await result.json()).capability!=="SalesAdmin")return <main><h1>Access denied</h1><p>Sales Admin access is required.</p></main>;
  return <div className="admin-shell"><aside className="admin-sidebar"><a className="sidebar-brand" href="/">DONY <small>ADMIN CONSOLE</small></a><p>CATALOG</p><nav aria-label="Staff navigation"><a href="/admin/products" aria-current="page"><span aria-hidden="true">◇</span> Products</a></nav></aside><main className="admin-products">{children}</main></div>;
}
