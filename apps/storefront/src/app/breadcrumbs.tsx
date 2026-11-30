import Link from "next/link";

// One breadcrumb for every Storefront page: Home first, each ancestor a link, the last item is the current page.
// Rule: pages navigate up through these crumbs only; no separate "← Back" arrows.
export type Crumb = readonly [label: string, href?: string];

export function Breadcrumbs({ trail }: { trail: Crumb[] }) {
  const all: Crumb[] = [["Home", "/"], ...trail];
  return <nav className="store-breadcrumb" aria-label="Breadcrumb"><ol>
    {all.map(([label, href], i) => <li key={i}>{i < all.length - 1 && href ? <Link href={href}>{label}</Link> : <span aria-current={i === all.length - 1 ? "page" : undefined}>{label}</span>}</li>)}
  </ol></nav>;
}
