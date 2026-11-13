import { CatalogGrid } from "./catalog-grid";
export const metadata = { title: "WeaveLink | Catalog" };

export default function CatalogPage() {
  return <main className="catalog-page">
    <nav className="catalog-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span>Catalog</span></nav>
    <div className="catalog-heading"><p className="catalog-kicker">PRODUCT CATALOG</p><h1>Product Catalog</h1><p>Explore base garments to customize for your next order.</p></div>
    <CatalogGrid />
  </main>;
}
