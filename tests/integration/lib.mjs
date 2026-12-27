// Shared helpers for test plan §3 "02_integration" cases. Each case script calls the local Storefront and Staff APIs,
// records expected versus observed per step, and writes result.md into a new run folder. Run from the repository root:
//   node tests/integration/<CASE>.mjs docs/testing/test_evidence/<app>/02_integration/<CASE>_<slug>/run-NNN_YYYY-MM-DD
// Safety: refuses non-local origins, never prints cookies, passwords or tokens, and never overwrites a run folder.
// Note: localhost still uses the shared class Supabase from .env; each case states what it writes and how it ends.
import { execSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { relative, resolve } from "node:path";

process.loadEnvFile(new URL("../../.env", import.meta.url));
export const store = process.env.STOREFRONT_ORIGIN, staff = process.env.STAFF_ORIGIN;
for (const origin of [store, staff]) if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin ?? "")) {
  console.error("Refusing to run: STOREFRONT_ORIGIN and STAFF_ORIGIN must be local http origins.");
  process.exit(2);
}
export const accounts = {
  customer: [process.env.DEMO_CUSTOMER_EMAIL, process.env.DEMO_CUSTOMER_PASSWORD],
  salesAdmin: [process.env.DEMO_STAFF_EMAIL, process.env.DEMO_STAFF_PASSWORD],
  sales: [process.env.SUPABASE_UAT_SALES_EMAIL, process.env.SUPABASE_UAT_SALES_PASSWORD],
  // Owner approval 2026-12-18 (C3-9, C3-10): a second synthetic Sales and the UAT Customer, whose current password is in the team demo guide.
  salesB: ["demo.user02@example.invalid", process.env.SUPABASE_MIGRATED_SYNTHETIC_PASSWORD],
  customerB: readFileSync(new URL("../../docs/weavelink-guideline.md", import.meta.url), "utf8").match(/^\| Storefront \| Customer \| (\S+) \| (\S+) \|/m)?.slice(1) ?? [],
};

/** One HTTP call; returns status, parsed JSON (or null), and response headers. The cookie value never leaves this module. */
export async function call(origin, method, path, { cookie, body, key, headers = {}, originHeader = origin } = {}) {
  const res = await fetch(`${origin}${path}`, { method, redirect: "manual", headers: {
    ...(originHeader ? { Origin: originHeader } : {}), ...(cookie ? { Cookie: cookie } : {}),
    ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(key ? { "Idempotency-Key": key } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let json = null; try { json = JSON.parse(text); } catch { /* not JSON */ }
  return { status: res.status, json, headers: res.headers };
}

const sessions = [];
export async function signIn(origin, [email, password]) {
  if (!email || !password) throw new Error("A required account is missing from .env.");
  const r = await call(origin, "POST", "/api/auth/login", { body: { email, password } });
  const cookie = r.headers.get("set-cookie")?.split(";")[0];
  if (r.status !== 200 || !cookie) throw new Error(`Sign-in failed with ${r.status} (${r.json?.error?.code ?? "no code"}).`);
  sessions.push([origin, cookie]);
  return cookie;
}
export async function signOutAll() { for (const [origin, cookie] of sessions.splice(0)) await call(origin, "POST", "/api/auth/logout", { cookie }); }

/** Collects steps; a step passes only when every listed check holds. */
export class Run {
  // RUN_TYPE and RUN_PREVIOUS label a rerun (for example Regression and the earlier run) for scripts without those arguments.
  constructor(meta) { this.meta = { ...meta, type: meta.type ?? process.env.RUN_TYPE, previous: meta.previous && meta.previous !== "none" ? meta.previous : process.env.RUN_PREVIOUS ?? meta.previous }; this.steps = []; this.started = new Date(); }
  step(expected, observed, pass, evidence = "This file") { this.steps.push({ expected, observed, pass: !!pass, evidence }); return !!pass; }
  get passed() { return this.steps.length > 0 && this.steps.every(s => s.pass); }
  write(dir, { blocked } = {}) {
    if (!dir) throw new Error("Pass the new run folder as the first argument.");
    const path = resolve(dir);
    if (existsSync(path)) throw new Error(`Run folder already exists; never overwrite: ${dir}`);
    mkdirSync(path, { recursive: true });
    const sha = execSync("git rev-parse --short HEAD").toString().trim(), dirty = execSync("git status --short -- apps packages supabase").toString().trim();
    const script = relative(path, resolve(this.meta.script)).replaceAll("\\", "/");
    const stamp = d => d.toLocaleString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }) + " (+07:00)";
    const outcome = blocked ? `**BLOCKED**. ${blocked}` : this.passed ? "**PASS**. Every step met its expectation" : `**FAIL**. First divergence at step ${this.steps.findIndex(s => !s.pass) + 1}`;
    const rows = this.steps.map((s, i) => `| ${i + 1} | ${s.expected} | ${s.pass ? "" : "**Mismatch:** "}${s.observed} | ${s.evidence} |`).join("\n");
    writeFileSync(`${path}/result.md`, `# ${this.meta.id} · ${dir.split("/").pop().split("_")[0]} · ${this.meta.title}

- Cycle / application / test type / method: Cycle ${this.meta.cycle ?? 3} / ${this.meta.app} / ${this.meta.type ?? (this.meta.previous && this.meta.previous !== "none" ? "Retest" : "Initial")} / ${this.meta.method ?? "02_integration"}
- Requirement and case revision: ${this.meta.requirement}. Case revision ${this.meta.revision ?? "2026-12-15"}
- Started / finished / time zone / tester: ${stamp(this.started)} to ${stamp(new Date())}. Tester QA (Quốc Anh), executed by an AI agent
- Branch / app SHA / test script SHA / working tree: app \`${sha}\`${dirty ? " with local application changes" : ", no local application changes"}. Script [${this.meta.script}](${script}) at \`${sha}\` plus uncommitted changes when first run
- Environment: local \`next dev\` Storefront ${store} and Staff ${staff}, backed by the shared class Supabase through \`.env\` (values not printed)
- Dataset / role: ${this.meta.dataset}
- Preconditions and fixture aliases: ${this.meta.preconditions}
- Command or manual procedure: ${this.meta.command ?? `\`node ${this.meta.script} <this run folder>\``} from the repository root
- Previous run / bug / fix reference: ${this.meta.previous ?? "none"}
- Outcome and reason: ${outcome}

| Step | Expected | Observed | Evidence link |
|---|---|---|---|
${rows}

## Cleanup and final data checks

${this.meta.cleanup}

## Limits, service usage and follow-up

- Request shapes and responses are summarized; cookies, passwords and tokens are never recorded.
- Supabase: reached only through the local apps' own APIs (no direct SQL, no MCP). No n8n, Vercel, email or paid calls.
${this.meta.limits ?? ""}
`);
    console.log(`${this.meta.id}: ${blocked ? "BLOCKED" : this.passed ? "PASS" : "FAIL"} (${this.steps.filter(s => s.pass).length}/${this.steps.length} steps) → ${dir}/result.md`);
  }
}
export const code = r => `${r.status}${r.json?.error?.code ? ` ${r.json.error.code}` : ""}`;
