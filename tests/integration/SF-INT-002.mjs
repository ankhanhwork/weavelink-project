// SF-INT-002 · Public catalog returns Published products only, with correct prices, filters and paging (MFG-04, S14, S15).
// Read-only, no sign-in. Usage: node tests/integration/SF-INT-002.mjs <new run folder> <expected.json from SF-INT-002.expected.sql>
import { readFileSync, writeFileSync } from "node:fs";
import { Run, call, code, store } from "./lib.mjs";

const [dir, expectedPath] = process.argv.slice(2);
const exp = JSON.parse(readFileSync(expectedPath, "utf8"));
const run = new Run({ id: "SF-INT-002", title: "Public catalog: Published only, prices, filters and paging", app: "Storefront", script: "tests/integration/SF-INT-002.mjs",
  requirement: "[MFG-04](../../../../../../../docs/spec/specs/spec-MFG-04.md) Published-only results, allowlisted filters, BR-008 volume pricing; [S14](../../../../../../../docs/spec/screens/S14-product-catalog.md), [S15](../../../../../../../docs/spec/screens/S15-product-detail.md)",
  dataset: `Synthetic class catalog, Guest. ${exp.published.length} Published products; one Archived, Draft and Hidden sample`,
  preconditions: `Expected values computed by [SF-INT-002.expected.sql](../../../../../../../tests/integration/SF-INT-002.expected.sql) at ${exp.computed_at} (read-only), saved as [expected.json](expected.json). The shared database has migrations that are not in \`dev\` (see the QA tracker), including price tiers, so this run describes \`dev\` code against that data`,
  cleanup: "Read-only; nothing to clean up." });

const want = new Map(exp.published.map(p => [p.product_id, p]));
const all = async q => (await call(store, "GET", `/api/catalog?page_size=100${q}`)).json;
const ids = list => list.map(p => p.product_id);
const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));

const first = await call(store, "GET", "/api/catalog?page_size=100");
const list = first.json?.products ?? [];
run.step("GET /api/catalog → 200 and exactly the Published products", `${code(first)}, ${list.length} of ${want.size}, total ${first.json?.total}`,
  first.status === 200 && first.json?.total === want.size && sameSet(ids(list), [...want.keys()]));
const wrong = list.filter(p => Number(p.price_from) !== Number(want.get(p.product_id)?.price_from));
run.step("Every card's From price equals the MOQ tier plus the cheapest fabric", wrong.length ? `${wrong.length} differ: ${wrong.slice(0, 3).map(p => `${p.product_id.slice(0, 8)} ${p.price_from} ≠ ${want.get(p.product_id)?.price_from}`).join("; ")}` : `${list.length}/${list.length} match`, list.length > 0 && !wrong.length);

const pages = [];
for (let page = 1; page <= Math.ceil(want.size / 5); page++) pages.push(...((await call(store, "GET", `/api/catalog?page_size=5&page=${page}&sort=name`)).json?.products ?? []));
const beyond = (await call(store, "GET", `/api/catalog?page_size=5&page=99`)).json;
run.step("Paging with page_size=5 covers every product once; a page past the end is empty with the same total", `${pages.length} rows, ${new Set(ids(pages)).size} unique; page 99: ${beyond?.products?.length} rows, total ${beyond?.total}`,
  pages.length === want.size && new Set(ids(pages)).size === want.size && beyond?.products?.length === 0 && beyond?.total === want.size);

const category = exp.published[0].category, expCat = exp.published.filter(p => p.category === category).map(p => p.product_id);
const byCat = await all(`&category=${encodeURIComponent(category)}`);
run.step(`Filter category "${category}" returns exactly its Published products`, `${byCat?.products?.length} of ${expCat.length}`, sameSet(ids(byCat?.products ?? []), expCat));
const expM = exp.published.filter(p => p.sizes.includes("M")).map(p => p.product_id), bySize = await all("&size=M");
run.step("Filter size M returns exactly the products offering M", `${bySize?.products?.length} of ${expM.length}`, sameSet(ids(bySize?.products ?? []), expM));

const asc = (await all("&sort=unit_price_vnd"))?.products ?? [], desc = (await all("&sort=price_desc"))?.products ?? [];
const ordered = (l, dir) => l.every((p, i) => i === 0 || (Number(p.price_from) - Number(l[i - 1].price_from)) * dir >= 0);
run.step("Sorting by price ascending and descending orders the From prices and keeps every product", `ascending ${ordered(asc, 1)} (${asc.length}), descending ${ordered(desc, -1)} (${desc.length})`,
  asc.length === want.size && desc.length === want.size && ordered(asc, 1) && ordered(desc, -1));

const ok = await call(store, "GET", `/api/catalog/${exp.published[0].product_id}`);
run.step("Published product detail → 200", code(ok), ok.status === 200);
const hidden = [];
for (const u of exp.unpublished) { const r = await call(store, "GET", `/api/catalog/${u.product_id}`); hidden.push(`${u.status} ${code(r)}${ids(list).includes(u.product_id) ? " (listed!)" : ""}`); }
run.step("Archived, Draft and Hidden products are not listed and their detail → 404", hidden.join("; "), exp.unpublished.length >= 3 && hidden.every(h => h.includes("404") && !h.includes("listed")));
const missing = await call(store, "GET", "/api/catalog/00000000-0000-4000-8000-000000000000"), malformed = await call(store, "GET", "/api/catalog/not-a-uuid");
run.step("Unknown and malformed product IDs → 404", `${code(missing)}; ${code(malformed)}`, missing.status === 404 && malformed.status === 404);

const bad = [["page_size=101", 400], ["page=0", 400], ["sort=popular", 400], ["foo=1", 400], ["size=M&size=L", 400], ["category=Unknown", 422], ["min_price=200000&max_price=100000", 422], ["cat=does_not_exist", 422]];
const got = [];
for (const [q, status] of bad) { const r = await call(store, "GET", `/api/catalog?${q}`); got.push({ q, status, r }); }
run.step("Invalid requests are refused without broadening the query: unknown or repeated parameters and bad paging → 400; unknown values and reversed price range → 422",
  got.map(g => `${g.q} → ${g.r.status}`).join("; "), got.every(g => g.r.status === g.status && !g.r.json?.products));

run.write(dir);
writeFileSync(`${dir}/expected.json`, JSON.stringify(exp, null, 2) + "\n");
