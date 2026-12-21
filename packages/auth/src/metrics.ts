import { subscribe } from "node:diagnostics_channel";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import os from "node:os";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { log, telemetry } from "./telemetry.ts";

type Route = { page: string; regex: string };
const buckets = [0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10];
const requests = new Map<string, { counts: number[]; sum: number; total: number }>();

/** Route patterns only: IDs and search terms must never become metric labels or log fields. */
export function routeNames(manifest: { staticRoutes: Route[]; dynamicRoutes: Route[] }) {
  const routes = [...manifest.staticRoutes, ...manifest.dynamicRoutes].map(r => ({ page: r.page, regex: new RegExp(r.regex) }));
  return (url: string) => { const path = url.split("?")[0]; return routes.find(r => r.regex.test(path))?.page ?? "unmatched"; };
}

function observe(labels: string, seconds: number) {
  let entry = requests.get(labels);
  if (!entry) requests.set(labels, entry = { counts: buckets.map(() => 0), sum: 0, total: 0 });
  buckets.forEach((limit, i) => { if (seconds <= limit) entry.counts[i]++; });
  entry.sum += seconds; entry.total++;
}

/** Logs an uncaught server error without its message, which can contain user input. */
export function logServerError(error: unknown, route: string) {
  const e = error as { name?: string; code?: string; digest?: string; stack?: string };
  log("error", "uncaught server error", { route, name: e?.name, code: e?.code, digest: e?.digest,
    stack: e?.stack?.split("\n").filter(line => /^\s+at /.test(line)).slice(0, 10).map(line => line.trim()) });
}

/** Off unless METRICS_PORT is set. The metrics use their own port, so the website never serves them. */
export function startTelemetry(service: string) {
  telemetry.service = service;
  if (!process.env.METRICS_PORT) return;
  const routeOf = routeNames(JSON.parse(readFileSync(".next/routes-manifest.json", "utf8")));
  const loop = monitorEventLoopDelay({ resolution: 20 });
  loop.enable();

  const server = createServer(async (_request, response) => {
    // Asking the app itself also proves that it still answers requests.
    const ready = await fetch(`http://127.0.0.1:${process.env.PORT ?? 3000}/api/health/ready`, { signal: AbortSignal.timeout(4000) }).then(r => r.ok, () => false);
    response.setHeader("Content-Type", "text/plain; version=0.0.4").end(render(ready, loop.percentile(99) / 1e9));
    loop.reset();
  });

  subscribe("http.server.request.start", message => {
    const { request, response, server: source } = message as { request: IncomingMessage; response: ServerResponse; server: Server };
    const url = request.url ?? "/";
    if (source === server || url.startsWith("/_next/") || url.startsWith("/api/health/")) return;
    const given = request.headers["x-request-id"];
    const id = typeof given === "string" && /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(given) ? given : randomUUID();
    const started = performance.now(), route = routeOf(url), method = request.method ?? "GET";
    response.setHeader("X-Request-Id", id);
    // Node publishes this event just before it runs the request handler, in the same call.
    telemetry.request.enterWith(id);
    response.once("close", () => {
      const seconds = (performance.now() - started) / 1000;
      const status = response.writableFinished ? `${Math.floor(response.statusCode / 100)}xx` : "aborted";
      observe(`route="${route}",method="${method}",status_class="${status}"`, seconds);
      log(status === "5xx" ? "error" : "info", "request", { request_id: id, method, route, status: response.statusCode, aborted: status === "aborted" || undefined, duration_ms: Math.round(seconds * 1000) });
    });
  });
  server.listen(Number(process.env.METRICS_PORT));
}

function render(ready: boolean, loopDelay: number) {
  const lines: string[] = [];
  const metric = (name: string, type: string, help: string, samples: [labels: string, value: number][]) => {
    lines.push(`# HELP ${name} ${help}`, `# TYPE ${name} ${type}`, ...samples.map(([labels, value]) => `${name}${labels && `{${labels}}`} ${value}`));
  };
  lines.push("# HELP http_request_duration_seconds Time from request to finished response.", "# TYPE http_request_duration_seconds histogram");
  for (const [labels, { counts, sum, total }] of requests) {
    buckets.forEach((limit, i) => lines.push(`http_request_duration_seconds_bucket{${labels},le="${limit}"} ${counts[i]}`));
    lines.push(`http_request_duration_seconds_bucket{${labels},le="+Inf"} ${total}`, `http_request_duration_seconds_sum{${labels}} ${sum}`, `http_request_duration_seconds_count{${labels}} ${total}`);
  }
  const pools = [...telemetry.pools], sum = (pick: (pool: (typeof pools)[number]) => number) => pools.reduce((n, pool) => n + pick(pool), 0);
  const cpu = process.cpuUsage(), host = os.cpus().map(c => c.times);
  metric("weavelink_ready", "gauge", "1 when the app and its database answer.", [["", Number(ready)]]);
  metric("weavelink_db_connections", "gauge", "Database connections by state.", [['state="in_use"', sum(p => p.totalCount - p.idleCount)], ['state="idle"', sum(p => p.idleCount)]]);
  metric("weavelink_db_connections_max", "gauge", "Largest number of connections allowed.", [["", sum(p => p.options.max)]]);
  metric("weavelink_db_waiting_requests", "gauge", "Requests waiting for a connection.", [["", sum(p => p.waitingCount)]]);
  metric("weavelink_db_connection_failures_total", "counter", "Connections that could not be opened.", [["", telemetry.connectionFailures]]);
  metric("process_cpu_seconds_total", "counter", "CPU time used by the app.", [["", (cpu.user + cpu.system) / 1e6]]);
  metric("process_resident_memory_bytes", "gauge", "Memory used by the app.", [["", process.memoryUsage.rss()]]);
  metric("process_start_time_seconds", "gauge", "Start time of the app.", [["", performance.timeOrigin / 1000]]);
  metric("nodejs_eventloop_delay_p99_seconds", "gauge", "Event loop delay since the last scrape.", [["", loopDelay || 0]]);
  metric("host_cpu_seconds_total", "counter", "CPU time of the machine by state.", [
    ['state="busy"', host.reduce((n, t) => n + t.user + t.nice + t.sys + t.irq, 0) / 1000], ['state="idle"', host.reduce((n, t) => n + t.idle, 0) / 1000]]);
  metric("host_memory_free_bytes", "gauge", "Free memory of the machine.", [["", os.freemem()]]);
  metric("host_memory_total_bytes", "gauge", "Total memory of the machine.", [["", os.totalmem()]]);
  return lines.join("\n") + "\n";
}
