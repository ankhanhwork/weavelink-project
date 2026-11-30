import {Breadcrumbs} from "../breadcrumbs";
import { CatalogGrid } from "./catalog-grid";
export const metadata = { title: "WeaveLink | Catalog" };

export default function CatalogPage() {
  return <main className="catalog-page">
    <Breadcrumbs trail={[["Catalog"]]}/>
    <div className="catalog-heading"><p className="catalog-kicker">PRODUCT CATALOG</p><h1>Product Catalog</h1><p>Explore base garments to customize for your next order.</p></div>
    <CatalogGrid />
  </main>;
}
