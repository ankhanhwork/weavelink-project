// Watches the hosted sites as one visitor: four read-only requests per round, no sign-in. Not a load test.
import http from "k6/http";
import { sleep } from "k6";
import { Gauge } from "k6/metrics";

const up = new Gauge("hosted_up"), seconds = new Gauge("hosted_seconds");
const SF = "https://weavelink-storefront.vercel.app", ST = "https://weavelink-staff.vercel.app";
// "data" needs the database: the catalog reads it, and Staff looks up the made-up session there (401 when it can, 503 when it cannot).
const CHECKS = [
  { service: "storefront", name: "page", url: `${SF}/login`, status: 200 },
  { service: "storefront", name: "data", url: `${SF}/api/catalog`, status: 200, valid: (r) => r.json("total") > 0 },
  { service: "staff", name: "page", url: `${ST}/staff/login`, status: 200 },
  { service: "staff", name: "data", url: `${ST}/api/auth/session`, status: 401, headers: { Cookie: `__Host-weavelink_staff=${"a".repeat(43)}` } },
];
// A hosted site is never broken on purpose. The rehearsal asks for an address that does not exist for 3 minutes, under its own name.
const REHEARSAL = { service: "rehearsal", name: "page", url: `${SF}/monitoring-rehearsal`, status: 200 };
const started = Date.now(), minutes = () => (Date.now() - started) / 60000;

export const options = { vus: 1, duration: __ENV.PROBE_FOR };

export default function () {
  const rehearse = __ENV.REHEARSAL ? [minutes() > 1 && minutes() < 4 ? REHEARSAL : { ...REHEARSAL, url: `${SF}/login` }] : [];
  for (const { service, name, url, status, valid, headers } of [...CHECKS, ...rehearse]) {
    const res = http.get(url, { headers, redirects: 0, timeout: "15s", tags: { name: `${service} ${name}` } });
    const ok = res.status === status && (!valid || valid(res)), tags = { service, check: name };
    up.add(ok ? 1 : 0, tags); seconds.add(res.timings.duration / 1000, tags);
    if (!ok) console.warn(`${service} ${name}: ${res.status || res.error}`);
  }
  sleep(30);
}
