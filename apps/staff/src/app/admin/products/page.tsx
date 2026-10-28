import { headers } from "next/headers";
import { session } from "@weavelink/auth/server";
import { redirect } from "next/navigation";
import { ProductList } from "./product-list";

export const dynamic = "force-dynamic";
export default async function ProductsPage() {
  const incoming = await headers();
  const response = await session(new Request("http://localhost/api/auth/session", { headers: { cookie: incoming.get("cookie") ?? "" } }), "Staff");
  if (response.status === 401) redirect("/staff/login?return_to=%2Fadmin%2Fproducts");
  if (!response.ok) return <main><h1>Products unavailable</h1><p>Please try again later.</p></main>;
  const identity = await response.json();
  if (identity.capability !== "SalesAdmin") return <main><h1>Access denied</h1><p>This page requires a Sales Admin account.</p></main>;
  return <div className="admin-shell"><aside className="admin-sidebar"><a className="sidebar-brand" href="/">DONY <small>ADMIN CONSOLE</small></a><p>CATALOG</p><nav aria-label="Staff navigation"><a href="/admin/products" aria-current="page"><span aria-hidden="true">◇</span> Products</a></nav></aside><main className="admin-products"><div className="admin-intro"><p className="admin-eyebrow">Catalog / <strong>Products</strong></p><h1>Products</h1><p>Manage your configurable garment bases.</p></div><ProductList /></main></div>;
}
