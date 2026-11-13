import { systemAdminGate } from "../gate";
import { Configuration } from "./configuration";

export const dynamic = "force-dynamic";
export default async function ConfigurationPage() {
  const denied = await systemAdminGate("/system/configuration");
  if (denied) return denied;
  return <main className="admin-products"><div className="admin-intro"><p className="admin-eyebrow">System / <strong>Configuration</strong></p><h1>System Configuration</h1><p>Settings that change how Dony works. Each save creates a new version; earlier versions stay in the log. <a href="/system/logs">View logs</a></p></div><Configuration /></main>;
}
