import { systemAdminGate } from "../gate";
import { SystemLogs } from "./logs";

export const dynamic = "force-dynamic";
export default async function LogsPage() {
  const denied = await systemAdminGate("/system/logs");
  if (denied) return denied;
  return <main className="admin-products"><div className="admin-intro"><p className="admin-eyebrow">System / <strong>Logs</strong></p><h1>System Log Viewer</h1><p>Read-only audit events from the last 365 days. Passwords, tokens and card data are never recorded. <a href="/system/configuration">Configuration</a></p></div><SystemLogs /></main>;
}
