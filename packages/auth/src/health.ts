import "server-only";
import { withAuthConnection } from "./database.ts";

const headers = { "Cache-Control": "no-store" };
/** The process answers. Says nothing about its database. */
export const live = () => Response.json({ status: "ok" }, { headers });
/** The process can also reach its database, which every page needs. */
export async function ready() {
  try { await withAuthConnection(client => client.query("select 1")); return Response.json({ status: "ok" }, { headers }); }
  catch { return Response.json({ status: "unavailable" }, { status: 503, headers }); }
}
