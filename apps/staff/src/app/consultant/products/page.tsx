import { ProductList } from "../../admin/products/product-list";
export const metadata = { title: "WeaveLink | Staff - Products" };
export const dynamic = "force-dynamic";
export default function Page() {
  return <ProductList readOnly />;
}
