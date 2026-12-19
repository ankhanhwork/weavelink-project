import {Breadcrumbs} from "../breadcrumbs";
import { CatalogGrid } from "./catalog-grid";
export const metadata = { title: "WeaveLink | Catalog" };

export default function CatalogPage() {
  return <main className="sr-page">
    <div className="sr-wrap"><Breadcrumbs trail={[["Catalog"]]}/></div>
    <CatalogGrid />
  </main>;
}
