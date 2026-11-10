import { ProductList } from "./product-list";
export const metadata = { title: "WeaveLink | Staff - Products" };

export const dynamic = "force-dynamic";
export default async function ProductsPage() {
  return <><div className="admin-intro"><p className="admin-eyebrow">Catalog / <strong>Products</strong></p><h1>Products</h1><p>Manage your configurable garment bases.</p></div><ProductList /></>;
}
