import "../home/story.css";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { LANG_COOKIE, toLang } from "@weavelink/auth/language";
import { CatalogGrid } from "./catalog-grid";
import { catalogCopy } from "./copy";

// S14 Product Catalog, redesigned in the homepage's look (deep Dony-blue hero, dashed thread seam, paper cards).
// Search, filters, sort and pagination keep the S14 rules; see catalog-grid.tsx.
const lang = async () => toLang((await cookies()).get(LANG_COOKIE)?.value);
export async function generateMetadata(): Promise<Metadata> { return { title: catalogCopy(await lang()).meta }; }

export default async function CatalogPage() {
  return <main className="story cat-v2 bg-paper-alt font-[family-name:var(--font-sans)] text-ink">
    <CatalogGrid lang={await lang()} />
  </main>;
}
