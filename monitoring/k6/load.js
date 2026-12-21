import http from "k6/http";
import { check, sleep } from "k6";

// `name` is the dashboard label; keep IDs and search terms out of it.
const ROUTES = {
  storefront: [
    // Home answers 200 with a fallback message when it cannot read the database.
    { name: "/", path: "/", valid: (r) => !r.body.includes("temporarily unavailable") },
    { name: "/catalog", path: "/catalog" },
    { name: "/api/catalog", path: "/api/catalog?q=polo", valid: (r) => r.json("total") > 0 },
    { name: "/products/[id]", path: "/products/5c164018-f3c8-5a17-a8ac-71770c0d0e75" },
  ],
  // Read-only, as the synthetic Sales Admin from load-target/staff-session.sh.
  staff: [
    { name: "/admin/pipeline", path: "/admin/pipeline" },
    { name: "/api/sales/pipeline", path: "/api/sales/pipeline" },
    { name: "/api/admin/products", path: "/api/admin/products", valid: (r) => r.body.includes("product_id") },
    { name: "/api/admin/analytics", path: "/api/admin/analytics" },
  ],
}[__ENV.TARGET];
// Fixed on purpose: the isolated containers from docker-compose.load.yml, never a hosted site.
const BASE_URL = `http://${__ENV.TARGET}:3000`;
const params = __ENV.TARGET === "staff" ? { headers: { Cookie: `__Host-weavelink_staff=${__ENV.STAFF_TOKEN}` }, redirects: 0 } : {};

const p95 = __ENV.P95_LIMIT_MS;
// A rehearsal breaks the target on purpose, so it must not stop at the first errors.
const stop = !__ENV.REHEARSAL;
export const options = {
  vus: Number(__ENV.VUS),
  duration: __ENV.DURATION,
  summaryTrendStats: ["avg", "med", "p(95)", "p(99)", "max", "count"],
  // Stop points from test plan §7: errors above 5%, or p95 above the limit set from the baseline.
  thresholds: {
    http_req_failed: [{ threshold: "rate<0.05", abortOnFail: stop, delayAbortEval: "30s" }],
    ...(p95 ? { http_req_duration: [{ threshold: `p(95)<${p95}`, abortOnFail: stop, delayAbortEval: "30s" }] } : {}),
    // Always-true thresholds make k6 print one summary line per route.
    ...Object.fromEntries(ROUTES.map((r) => [`http_req_duration{name:${r.name}}`, ["max>=0"]])),
  },
};

export default function () {
  // Spread out the first click; otherwise all users start, and keep clicking, in lockstep.
  if (__ITER === 0) sleep(Math.random() * 4);
  for (const { name, path, valid } of ROUTES) {
    const res = http.get(`${BASE_URL}${path}`, { ...params, tags: { name } });
    check(res, { "status 200": (r) => r.status === 200, ...(valid ? { "content is complete": (r) => r.status === 200 && valid(r) } : {}) });
    sleep(0.5 + Math.random()); // 1 s on average
  }
}
