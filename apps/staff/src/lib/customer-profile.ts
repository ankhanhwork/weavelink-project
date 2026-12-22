import "server-only";
import type { PoolClient } from "pg";
import { withAuthConnection, withCatalogConnection, withOrdersConnection } from "@weavelink/auth/orders-db";
import { readSessionToken, tokenHash } from "@weavelink/auth/security";
import { readStorageImage, vectorDownload } from "@weavelink/auth/storage";
import { failure } from "@weavelink/auth/server";
import { uuid } from "./product-input.ts";

export type StaffRole = "Sales" | "SalesAdmin";
type Actor = { user_id: string; capability: StaffRole };
export class CustomerAccessError extends Error { constructor(readonly code: "SIGN_IN" | "FORBIDDEN") { super(code); } }

// Same visibility the customer sees in S25: approved own uploads and Dony versions shared for review.
const visibleVersion = `((v.source in ('CustomerUploaded','CustomerProvidedImport') and v.review_state='Approved'
  and (v.source<>'CustomerProvidedImport' or exists(select 1 from app_private.customer_provided_confirmations c where c.design_version_id=v.design_version_id)))
  or (v.source in ('DonyDesign','DonyTechnicalAdjustment') and v.review_state in ('SharedForReview','Approved','Superseded')))`;

async function staffActor(cookie: string | null): Promise<Actor> {
  const token = readSessionToken(cookie, "Staff");
  if (!token) throw new CustomerAccessError("SIGN_IN");
  const actor = await withAuthConnection(async c => (await c.query("select user_id,capability from app_private.resolve_session($1,'Staff')", [tokenHash(token)])).rows[0]);
  if (!actor) throw new CustomerAccessError("SIGN_IN");
  if (actor.capability !== "Sales" && actor.capability !== "SalesAdmin") throw new CustomerAccessError("FORBIDDEN");
  return actor;
}

// Row scope stays with the order policies: Sales only sees customers and orders currently assigned to them.
function asOrdersActor<T>(actor: Actor, operation: (client: PoolClient) => Promise<T>) {
  return withOrdersConnection(async client => {
    await client.query("select set_config('app.order_actor',$1,true),set_config('app.order_role',$2,true)", [actor.user_id, actor.capability]);
    return operation(client);
  });
}
async function canOpen(client: PoolClient, actor: Actor, id: string) {
  if (actor.capability === "SalesAdmin") return true;
  return (await client.query("select exists(select 1 from app_private.customer_assignments where customer_id=$1 and active) as ok", [id])).rows[0].ok as boolean;
}
// Staff read the customer's designs through the customer's own design scope, after the staff check above.
function asCustomerDesigns<T>(customerId: string, operation: (client: PoolClient) => Promise<T>) {
  return withAuthConnection(async client => {
    await client.query("set local role weavelink_design");
    await client.query("select set_config('app.design_customer',$1,true)", [customerId]);
    return operation(client);
  });
}

/** Directory rows with order totals; Sales get totals only for customers currently assigned to them. */
export async function customerDirectoryTotals(cookie: string | null) {
  const actor = await staffActor(cookie);
  const rows = await asOrdersActor(actor, async c => (await c.query(`
    with paid as (
      select o.customer_id, sum(p.amount_vnd) as amount from app_private.payment_attempts p join app_private.orders o using(order_id) where p.status='Succeeded' group by 1
      union all
      select o.customer_id, -sum(r.amount_vnd) from app_private.order_refunds r join app_private.orders o using(order_id) where r.status='Succeeded' group by 1)
    select o.customer_id,
      count(*) filter (where o.status<>'Cancelled')::integer as orders,
      count(*) filter (where o.status not in ('Completed','Cancelled'))::integer as active,
      max(o.created_at) as last_order_at,
      coalesce((select sum(amount) from paid where paid.customer_id=o.customer_id),0)::bigint as paid
    from app_private.orders o group by o.customer_id`)).rows);
  return { role: actor.capability, totals: new Map(rows.map(r => [r.customer_id as string, { orders: r.orders as number, active: r.active as number, paid: Number(r.paid), lastOrderAt: r.last_order_at as Date | null }])) };
}

export async function customerProfile(cookie: string | null, id: string) {
  if (!uuid.test(id)) return null;
  const actor = await staffActor(cookie);
  const account = await withAuthConnection(async c => (await c.query(`select user_id,full_name,email,created_at,verified_at,active,closed_at from app_private.users where user_id=$1 and customer_capability`, [id])).rows[0]);
  if (!account) return null;
  const sales = await asOrdersActor(actor, async c => {
    if (!await canOpen(c, actor, id)) return null;
    const orders = await c.query(`select order_id,order_number,product_name_snapshot,sku_snapshot,status,total_vnd,contract_total_vnd,balance_due_vnd,created_at,updated_at,design_id,size_quantities,
        buyer_type,buyer_legal_name,buyer_tax_id,billing_address,contact_phone,contact_email,recipient_name,phone,address_line,ward,province,country,estimated_delivery_to
        from app_private.orders where customer_id=$1 order by created_at desc,order_id`, [id]);
    const payments = await c.query(`select p.payment_attempt_id,p.order_id,o.order_number,p.purpose,p.amount_vnd,p.status,p.created_at,p.settled_at
        from app_private.payment_attempts p join app_private.orders o using(order_id) where o.customer_id=$1 order by p.created_at desc`, [id]);
    const refunds = await c.query(`select r.refund_id,r.order_id,o.order_number,r.amount_vnd,r.status,r.requested_at
        from app_private.order_refunds r join app_private.orders o using(order_id) where o.customer_id=$1 order by r.requested_at desc`, [id]);
    const assignments = await c.query(`select a.assignment_id,a.assigned_at,a.ended_at,a.active,u.full_name as sales_name
        from app_private.customer_assignments a left join app_private.users u on u.user_id=a.sales_user_id where a.customer_id=$1 order by a.assigned_at desc`, [id]);
    return { orders: orders.rows, payments: payments.rows, refunds: refunds.rows, assignments: assignments.rows };
  });
  if (!sales) return null;
  const work = await asCustomerDesigns(id, async c => {
    const designs = (await c.query(`select d.design_id,d.product_id,d.status,d.current_version,d.created_at,d.updated_at,d.source_design_request_id,
        v.source,v.review_state,v.configuration_json,p.name as product_name,
        (select m.name from app_private.print_methods m where m.print_method_id::text=v.configuration_json->>'print_method') as print_method,
        coalesce((select jsonb_agg(jsonb_build_object('asset_id',a.asset_id,'side',a.side,'x_mm',a.x_mm,'y_mm',a.y_mm,'width_mm',a.width_mm,'height_mm',a.height_mm,'vector',exists(select 1 from app_private.assets s where s.asset_id=a.asset_id and s.vector_asset_id is not null)) order by a.placement_id)
          from app_private.design_placements a where a.design_version_id=v.design_version_id),'[]') as placements,
        coalesce((select jsonb_agg(jsonb_build_object('side',pa.side,'width_mm',pa.width_mm,'height_mm',pa.height_mm)) from app_private.print_areas pa where pa.product_version_id=v.product_version_id),'[]') as areas,
        coalesce((select jsonb_agg(jsonb_build_object('side',vi.side,'asset_id',vi.asset_id,'frame',vi.print_frame))
          from app_private.product_variant_images vi join app_private.product_materials pm on pm.material_profile_id=vi.material_profile_id and pm.product_version_id=v.product_version_id
          where vi.product_id=d.product_id and vi.print_frame is not null and pm.material_label_snapshot=v.configuration_json->>'material' and vi.color_name=v.configuration_json->>'color'),'[]') as photos
      from app_private.designs d join app_private.design_versions v on v.design_id=d.design_id and v.version=d.current_version
      join app_private.product_versions p on p.product_version_id=v.product_version_id
      where d.customer_id=$1 and d.status in ('Saved','Delivered') and ${visibleVersion}
      order by d.updated_at desc,d.design_id`, [id])).rows;
    const requests = (await c.query(`select r.design_request_id,r.state,r.created_at,r.requested_deadline,coalesce(r.accepted_fee_vnd,r.fee_vnd) as fee_vnd,p.name as product_name
      from app_private.design_requests r join app_private.product_versions p on p.product_version_id=r.product_version_id
      where r.customer_id=$1 order by r.created_at desc`, [id])).rows;
    return { designs, requests };
  });
  return { role: actor.capability, account, ...sales, ...work };
}

/** Artwork of a visible design version, or the garment photo used to preview it. */
export async function customerDesignImage(request: Request, customerId: string, designId: string, assetId: string) {
  try {
    if (![customerId, designId, assetId].every(v => uuid.test(v))) return failure(404, "NOT_FOUND", "Image not found.");
    const actor = await staffActor(request.headers.get("cookie"));
    if (!await asOrdersActor(actor, c => canOpen(c, actor, customerId))) return failure(404, "NOT_FOUND", "Image not found.");
    const vector = new URL(request.url).searchParams.get("format") === "svg";
    const asset = await asCustomerDesigns(customerId, async c => (await c.query(`select f.storage_key,f.size_bytes,f.mime_type from app_private.assets a
      join app_private.assets f on f.asset_id=${vector ? "a.vector_asset_id" : "a.asset_id"}
      where a.asset_id=$3 and exists(select 1 from app_private.designs d join app_private.design_versions v on v.design_id=d.design_id
        join app_private.design_placements pl on pl.design_version_id=v.design_version_id
        where d.design_id=$2 and d.customer_id=$1 and pl.asset_id=a.asset_id and ${visibleVersion})`,
      [customerId, designId, assetId])).rows[0])
      // Garment photos are public catalog images, read the same way the Storefront catalog reads them.
      ?? (vector ? undefined : await withCatalogConnection(async c => (await c.query(`select a.storage_key,a.size_bytes,a.mime_type from app_private.assets a
        where a.asset_id=$1 and exists(select 1 from app_private.product_variant_images vi where vi.asset_id=a.asset_id and vi.print_frame is not null)`, [assetId])).rows[0]));
    if (vector) return asset ? await vectorDownload(asset.storage_key, asset.size_bytes) : failure(404, "NOT_FOUND", "Image not found.");
    const mime = asset && ({ PNG: "image/png", JPEG: "image/jpeg", WebP: "image/webp" } as Record<string, string>)[asset.mime_type];
    if (!mime) return failure(404, "NOT_FOUND", "Image not found.");
    const bytes = await readStorageImage(asset.storage_key);
    if (bytes.length !== Number(asset.size_bytes)) throw new Error("Stored image mismatch");
    // Asset IDs never change content, so a short private cache keeps the gallery quick.
    return new Response(new Uint8Array(bytes), { headers: { "Content-Type": mime, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=300" } });
  } catch (error) {
    if (error instanceof CustomerAccessError) return failure(error.code === "SIGN_IN" ? 401 : 403, error.code === "SIGN_IN" ? "AUTHENTICATION_REQUIRED" : "FORBIDDEN", error.code === "SIGN_IN" ? "Please sign in." : "You cannot access customers.");
    return failure(404, "NOT_FOUND", "Image not found.");
  }
}
