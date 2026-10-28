import "server-only";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { withCatalogConnection } from "@weavelink/auth/catalog-db";
import { readCatalog, readProduct } from "./catalog-query.ts";

const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
const missing = () => Response.json({ error: { code: "NOT_FOUND", message: "Product not found.", field_errors: {}, request_id: randomUUID() } }, { status: 404, headers });
function fail(error: unknown) {
  const status = typeof error === "object" && error !== null && "status" in error && (error.status === 400 || error.status === 422) ? error.status : 503;
  return Response.json({ error: { code: status === 503 ? "CATALOG_UNAVAILABLE" : "INVALID_FILTER", message: status === 503 ? "Catalog is temporarily unavailable." : "Check the catalog filters.", field_errors: {}, request_id: randomUUID() } }, { status, headers });
}
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

export async function catalogResponse(request: Request) {
  try { return Response.json(await readCatalog(new URL(request.url).searchParams), { headers }); }
  catch (error) { return fail(error); }
}
export async function productResponse(id: string) {
  try { const product = await readProduct(id); return product ? Response.json(product, { headers }) : missing(); }
  catch (error) { return fail(error); }
}
export async function imageResponse(id: string) {
  if (!uuid.test(id)) return missing();
  try {
    const result = await withCatalogConnection(client => client.query<{storage_key:string; size_bytes:string}>(
      "select storage_key,size_bytes from app_private.assets where asset_id=$1", [id]));
    const asset = result.rows[0];
    if (!asset || !/^demo-assets\/[a-f0-9-]{36}\.png$/.test(asset.storage_key)) return missing();
    // shortcut: demo images are packaged locally; use private Storage for uploaded assets.
    const data = await readFile(path.join(process.cwd(), "demo-assets", path.basename(asset.storage_key)));
    if (data.length !== Number(asset.size_bytes) || !data.subarray(0,8).equals(Buffer.from("89504e470d0a1a0a","hex"))) throw new Error("Invalid demo image");
    return new Response(new Uint8Array(data), { headers: { ...headers, "Content-Type": "image/png" } });
  } catch (error) { return fail(error); }
}
