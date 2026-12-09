// Local review page for print-placement marks: node tools/print-calibration/server.mjs (http://localhost:4321).
// Lists every flat photo, model photo and 360° front frame; marks are saved to landmarks.json as you work.
import http from "node:http";
import fs from "node:fs";
import pg from "pg";
const here = new URL(".", import.meta.url), root = new URL("../../", import.meta.url);
process.loadEnvFile(new URL(".env", root));
const tpl = new URL("apps/storefront/public/design-templates/", root);
const file = (n) => new URL(n, here), readJson = (u, d) => (fs.existsSync(u) ? JSON.parse(fs.readFileSync(u, "utf8")) : d);
const sql = `select distinct on (vi.asset_id) 'flat' kind, vi.asset_id id, v.subcategory_code style, vi.side, vi.color_name color, pm.material_label_snapshot label
  from app_private.product_variant_images vi join app_private.products p on p.product_id=vi.product_id
  join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version
  join app_private.product_materials pm on pm.material_profile_id=vi.material_profile_id and pm.product_version_id=v.product_version_id
  union all select 'model', asset_id, subcategory_code, side, color_name, label from app_private.subcategory_model_images`;
export async function items() {
  const db = new pg.Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
  await db.connect();
  await db.query("begin; set local role weavelink_catalog");
  const rows = (await db.query(sql)).rows.map((x) => ({ ...x, url: `/img/${x.id}` }));
  await db.query("rollback");
  await db.end();
  // 360° sets: style from spin-view.tsx (first style using a folder), front frame = 00.webp.
  const src = fs.readFileSync(new URL("apps/storefront/src/app/designs/new/spin-view.tsx", root), "utf8"), seen = new Set();
  for (const [, style, folder] of src.matchAll(/(\w+):\{folder:"([\w-]+)"/g)) {
    if (seen.has(folder)) continue;
    seen.add(folder);
    for (const c of ["white", "black", "navy"])
      if (fs.existsSync(new URL(`${folder}/${c}/frames.json`, tpl)))
        rows.push({ kind: "spin", id: `spin:${folder}/${c}`, style, side: "Front", color: c[0].toUpperCase() + c.slice(1), label: folder, url: `/design-templates/${folder}/${c}/00.webp` });
  }
  return rows.sort((a, b) => (a.style + a.kind + a.color + a.side + a.label).localeCompare(b.style + b.kind + b.color + b.side + b.label));
}
if (process.argv[1] && new URL(`file:///${process.argv[1].replace(/\\/g, "/")}`).href === import.meta.url) {
  const list = await items(), { noPrintZones } = await import(new URL("packages/domain/design/no-print.ts", root));
  // Current hard-coded no-print zones per style and side, as rectangles in mm from the print area top centre.
  const zones = () => Object.fromEntries(Object.entries(readJson(file("styles.json"))).filter(([k]) => k[0] !== "_").flatMap(([k, st]) => ["Front", "Back"].map((side) => [k + "/" + side, noPrintZones(k, side, ...st.area).map((z) => ({ label: z.label, x: z.x_mm - st.area[0] / 2, y: z.y_mm, w: z.width_mm, h: z.height_mm }))])));
  http.createServer(async (q, s) => {
    try {
      if (q.method === "POST" && q.url === "/api/landmarks") {
        let b = "";
        for await (const c of q) b += c;
        const { id, marks } = JSON.parse(b), all = readJson(file("landmarks.json"), {});
        all[id] = marks;
        fs.writeFileSync(file("landmarks.json"), JSON.stringify(all, null, 1));
        return s.end("{}");
      }
      if (q.method === "POST" && q.url === "/api/shapes") {
        let b = "";
        for await (const c of q) b += c;
        const { key, value } = JSON.parse(b), all = readJson(file("shapes.json"), {});
        if (!/^\w+\/(Front|Back)$/.test(key)) return (s.statusCode = 400), s.end();
        all[key] = value;
        fs.writeFileSync(file("shapes.json"), JSON.stringify(all, null, 1));
        return s.end("{}");
      }
      if (q.url === "/api/shapes") {
        s.setHeader("content-type", "application/json");
        return s.end(JSON.stringify({ auto: readJson(new URL("packages/domain/design/shape-outlines.json", root), {}), saved: readJson(file("shapes.json"), {}), zones: zones() }));
      }
      if (q.url === "/api/items") {
        s.setHeader("content-type", "application/json");
        return s.end(JSON.stringify({ items: list, styles: readJson(file("styles.json")), auto: readJson(file("landmarks.auto.json"), {}), marks: readJson(file("landmarks.json"), {}) }));
      }
      if (q.url.startsWith("/img/")) {
        const r = await fetch(`${process.env.STOREFRONT_ORIGIN}/api/catalog/images/${q.url.slice(5)}`);
        s.setHeader("content-type", r.headers.get("content-type") ?? "image/webp");
        return s.end(Buffer.from(await r.arrayBuffer()));
      }
      const name = q.url === "/" ? "index.html" : q.url === "/shapes" ? "shapes.html" : q.url.slice(1);
      const u = name.startsWith("design-templates/") ? new URL(name.slice(17), tpl) : file(name);
      if (!/^[\w./-]+$/.test(name) || name.includes("..") || !fs.existsSync(u)) return (s.statusCode = 404), s.end();
      s.setHeader("content-type", { html: "text/html", mjs: "text/javascript", json: "application/json", webp: "image/webp" }[name.split(".").pop()] ?? "application/octet-stream");
      s.end(fs.readFileSync(u));
    } catch (e) {
      s.statusCode = 500;
      s.end(String(e));
    }
  }).listen(process.env.PORT ?? 4321, () => console.log(`print calibration: http://localhost:${process.env.PORT ?? 4321} (${list.length} images)`));
}
