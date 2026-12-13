import Link from "next/link";
import { publishedStaffCatalog } from "../../../lib/staff-catalog";
import { staffPageRequest } from "../../../lib/staff-page-access";

type Product = { product_id: string; sku: string; name: string; category: string; price_from: number | null; min_order_quantity: number | null };
const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = (await searchParams).page ?? "1";
  const query = new URLSearchParams({ page, sort: "name" });
  const response = await publishedStaffCatalog(await staffPageRequest(`/consultant/products?${query}`));
  if (!response.ok) return <main className="admin-products"><h1>Product</h1><p role="alert">{(await response.json()).error.message}</p></main>;
  const { products, total, page: currentPage, pageSize } = await response.json() as { products: Product[]; total: number; page: number; pageSize: number };
  return <main className="admin-products">
    <h1>Product</h1>
    <div className="data-table-wrap"><table className="data-table">
      <thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Minimum order</th><th>Price from</th></tr></thead>
      <tbody>{products.map(product => <tr key={product.product_id}><td>{product.name}</td><td>{product.sku}</td><td>{product.category}</td><td>{product.min_order_quantity ?? "—"}</td><td>{product.price_from == null ? "—" : money.format(product.price_from)}</td></tr>)}</tbody>
    </table></div>
    {!products.length && <p>No published products on this page.</p>}
    <nav aria-label="Product pages">
      {currentPage > 1 && <Link href={`?page=${currentPage - 1}`}>Previous</Link>}{" "}
      {currentPage * pageSize < total && <Link href={`?page=${currentPage + 1}`}>Next</Link>}
    </nav>
  </main>;
}
