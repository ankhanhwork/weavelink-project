import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import type pg from "pg";

type Telemetry = { service: string; request: AsyncLocalStorage<string>; pools: Set<pg.Pool>; connectionFailures: number };
// Next.js loads separate copies of this module for instrumentation and routes, so the state lives on globalThis.
const shared = globalThis as typeof globalThis & { weavelinkTelemetry?: Telemetry };
export const telemetry: Telemetry = shared.weavelinkTelemetry ??= { service: "unknown", request: new AsyncLocalStorage(), pools: new Set(), connectionFailures: 0 };

/** The ID logged for the current request, so an error shown to a user can be found in the logs. */
export const requestId = () => telemetry.request.getStore() ?? randomUUID();

/** One JSON line. Never pass error messages, request bodies, raw URLs or user data. */
export function log(level: "info" | "error", message: string, fields: Record<string, unknown> = {}) {
  console[level](JSON.stringify({ time: new Date().toISOString(), level, service: telemetry.service, message, request_id: telemetry.request.getStore(), ...fields }));
}
