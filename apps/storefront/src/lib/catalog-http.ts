import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { withCatalogConnection } from "@weavelink/auth/catalog-db";
import { readCatalog, readProduct } from "./catalog-query.ts";
import {readStorageImage} from "@weavelink/auth/storage";
import { requestId } from "@weavelink/auth/telemetry";

const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
const missing = () => Response.json({ error: { code: "NOT_FOUND", message: "Product not found.", field_errors: {}, request_id: requestId() } }, { status: 404, headers });
function fail(error: unknown) {
  const status = typeof error === "object" && error !== null && "status" in error && (error.status === 400 || error.status === 422) ? error.status : 503;
  return Response.json({ error: { code: status === 503 ? "CATALOG_UNAVAILABLE" : "INVALID_FILTER", message: status === 503 ? "Catalog is temporarily unavailable." : "Check the catalog filters.", field_errors: {}, request_id: requestId() } }, { status, headers });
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
    const result = await withCatalogConnection(client => client.query<{storage_key:string; size_bytes:string;mime_type:string}>(
      "select storage_key,size_bytes,mime_type from app_private.assets where asset_id=$1", [id]));
    const asset = result.rows[0];
    if(asset?.storage_key.startsWith("product-images/")){
      const data=await readStorageImage(asset.storage_key);
      if(data.length!==Number(asset.size_bytes))throw new Error("Invalid stored size");
      // Visibility may have changed while Storage was responding.
      const eligible=await withCatalogConnection(client=>client.query("select asset_id from app_private.assets where asset_id=$1",[id]));
      if(!eligible.rows[0])return missing();
      const mime=({PNG:"image/png",JPEG:"image/jpeg",WebP:"image/webp"} as Record<string,string>)[asset.mime_type];if(!mime)return missing();
      return new Response(new Uint8Array(data),{headers:{...headers,"Content-Type":mime}});
    }
    if (!asset || !/^demo-assets\/[a-f0-9-]{36}\.png$/.test(asset.storage_key)) return missing();
    // Preserve the accepted, validated demo illustrations alongside private uploaded assets.
    const data = await readFile(path.join(process.cwd(), "demo-assets", path.basename(asset.storage_key)));
    if (data.length !== Number(asset.size_bytes) || !data.subarray(0,8).equals(Buffer.from("89504e470d0a1a0a","hex"))) throw new Error("Invalid demo image");
    return new Response(new Uint8Array(data), { headers: { ...headers, "Content-Type": "image/png" } });
  } catch (error) { return fail(error); }
}
