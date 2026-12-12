// Turn the marks into print placement: writes apply.sql (print_frame of flat and model photos, run it on the
// database) and updates chest_mm / print_top_mm in each 360° set's frames.json.
// usage: node tools/print-calibration/apply.mjs [--all] [style]   (default: reviewed marks only; --all also uses machine marks)
import fs from "node:fs";
import { items } from "./server.mjs";
import { frameOf, spinOf } from "./calc.mjs";
const here = new URL(".", import.meta.url), read = (n, d) => (fs.existsSync(new URL(n, here)) ? JSON.parse(fs.readFileSync(new URL(n, here), "utf8")) : d);
const styles = read("styles.json"), marks = read("landmarks.json", {}), auto = read("landmarks.auto.json", {}), all = process.argv.includes("--all"), only = process.argv.slice(2).find((a) => styles[a]);
const tpl = new URL("../../apps/storefront/public/design-templates/", import.meta.url), sql = [];
let done = 0, skipped = 0;
for (const it of (await items()).filter((x) => !only || x.style === only)) {
  const m = marks[it.id]?.checked || all ? marks[it.id] ?? auto[it.id] : null;
  if (!m) { skipped++; continue; }
  const st = styles[it.style];
  if (it.kind === "spin") {
    const f = new URL(`${it.id.slice(5)}/frames.json`, tpl), d = JSON.parse(fs.readFileSync(f, "utf8"));
    fs.writeFileSync(f, JSON.stringify({ ...d, ...spinOf(m, st, d.frames[0], d.size) }));
  } else {
    const table = it.kind === "flat" ? "product_variant_images" : "subcategory_model_images";
    sql.push(`update app_private.${table} set print_frame='${JSON.stringify(frameOf(m, st, m.aspect, 1))}'::jsonb where asset_id='${it.id}';`);
  }
  done++;
}
fs.writeFileSync(new URL("apply.sql", here), sql.join("\n") + "\n");
console.log(`${done} placed (${sql.length} photo frames in apply.sql, ${done - sql.length} 360° sets), ${skipped} not reviewed yet`);
