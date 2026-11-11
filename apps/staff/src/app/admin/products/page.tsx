import { ProductList } from "./product-list";
export const metadata = { title: "WeaveLink | Staff - Products" };

export const dynamic = "force-dynamic";
export default async function ProductsPage() {
  return <ProductList />;
}
