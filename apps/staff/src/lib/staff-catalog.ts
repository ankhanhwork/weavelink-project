import "server-only";
import { withAuthConnection } from "@weavelink/auth/catalog-db";
import { readSessionToken, tokenHash } from "@weavelink/auth/security";
import { failure, headers } from "@weavelink/auth/server";
import {priceSummary} from "../../../../packages/domain/catalog/pricing.ts";

export function staffCatalog(request: Request) {
  return readStaffCatalog(request, false);
}

export function publishedStaffCatalog(request: Request) {
  return readStaffCatalog(request, true);
}

async function readStaffCatalog(request: Request, publishedOnly: boolean): Promise<Response> {
  const token = readSessionToken(request.headers.get("cookie"), "Staff");
  if (!token) return failure(401, "AUTHENTICATION_REQUIRED", "Please sign in.");
  try {
    return await withAuthConnection(async client => {
      const identity = await client.query("select user_id, capability from app_private.resolve_session($1,$2)", [tokenHash(token), "Staff"]);
      if (!identity.rows[0]) return failure(401, "AUTHENTICATION_REQUIRED", "Please sign in.");
      if (identity.rows[0].capability !== "SalesAdmin" && !(publishedOnly && identity.rows[0].capability === "Sales")) return failure(403, "FORBIDDEN", "You cannot access products.");
      const params = new URL(request.url).searchParams;
      for (const key of params.keys()) if (!["q", "status", "category", "page", "page_size", "sort"].includes(key) || params.getAll(key).length !== 1) return failure(400, "INVALID_REQUEST", "Check the filters.");
      const sort=params.get("sort");
      const orders:Record<string,string>={name:"v.name asc nulls last",unit_price_vnd:"v.base_unit_price_vnd asc nulls last",created_at:"p.created_at desc"};
      if(sort!==null&&!Object.hasOwn(orders,sort))return failure(400,"INVALID_SORT","Choose a supported sort.");
      const parsePage = (key: string, fallback: number, max: number) => {
        const raw=params.get(key); if (raw === null) return fallback;
        if (!/^[1-9][0-9]*$/.test(raw)) return null;
        const value=Number(raw); return Number.isSafeInteger(value) && value<=max ? value : null;
      };
      const pageSize = parsePage("page_size",20,100);
      const page = parsePage("page",1,Math.floor(Number.MAX_SAFE_INTEGER/(pageSize ?? 1)));
      if (page === null || pageSize === null) return failure(400, "INVALID_REQUEST", "Check the pagination.");
      const status = publishedOnly ? "Published" : params.get("status"), q = params.get("q")?.trim() || null, category = params.get("category")?.trim() || null;
      if ((status !== null && !["Draft","Published","Hidden","Archived"].includes(status)) || (q && (Array.from(q).length>100 || q.includes("\0"))) || (category && (Array.from(category).length>120 || category.includes("\0")))) return failure(422,"INVALID_FILTER","Check the filters.");
      // The role is read-only and is entered only after the active Staff session is verified.
      await client.query("reset role");
      await client.query("set local role weavelink_catalog_admin");
      const source = `from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version
        where ($1::text is null or p.status=$1) ${publishedOnly ? "and p.status='Published'" : ""} and ($2::text is null or position(lower($2) in lower(coalesce(v.name,'')))>0 or position(lower($2) in lower(p.sku))>0) and ($3::text is null or v.category=$3)`;
      const count=await client.query<{total:string}>(`select count(*)::text as total ${source}`,[status,q,category]);
      // Tab counts follow the search and category but ignore the selected status.
      const tabs=await client.query<{status:string;total:string}>(`select p.status, count(*)::text as total ${source} group by p.status`,[null,q,category]);
      const statusCounts=Object.fromEntries(tabs.rows.filter(r=>r.status).map(r=>[r.status,Number(r.total)]));
      const categories=(await client.query<{category:string}>(`select distinct v.category from app_private.product_versions v join app_private.products p on p.product_id=v.product_id and v.version=p.current_version where v.category is not null ${publishedOnly ? "and p.status='Published'" : ""} order by v.category`)).rows.map(r=>r.category);
      const rows=await client.query(`select p.product_id,p.sku,p.status,p.updated_at,p.current_version,v.name,v.category,v.base_unit_price_vnd,v.min_order_quantity,v.max_units_per_order,
        coalesce((select jsonb_agg(m.option_surcharge_vnd) from app_private.product_materials m where m.product_version_id=v.product_version_id),'[]') as surcharges,
        coalesce((select jsonb_agg(jsonb_build_object('from',t.quantity_from,'to',t.quantity_to,'unit_price_vnd',t.unit_price_vnd)) from app_private.volume_pricing_tiers t where t.product_version_id=v.product_version_id),'[]') as tiers ${source} order by ${sort?orders[sort]:"p.updated_at desc"},p.product_id limit $4 offset $5`,[status,q,category,pageSize,(page-1)*pageSize]);
      const products=rows.rows.map(row => {
        if (row.base_unit_price_vnd === null) return row;
        const value=Number(row.base_unit_price_vnd);
        if (!Number.isSafeInteger(value) || value<0) throw new Error("Invalid price");
        // The same "From" price the catalog card shows, with its parts (MOQ tier + cheapest fabric).
        const {surcharges=[],tiers=[],...rest}=row,price=priceSummary(tiers.map((t:{from:number;to:number|null;unit_price_vnd:string})=>({...t,unit_price_vnd:Number(t.unit_price_vnd)})),surcharges.map(Number),row.min_order_quantity??1);
        return {...rest,base_unit_price_vnd:value,price_from:price?.from??null,price_tier:price?.from_tier??null,price_material:price?.material??null};
      });
      if(publishedOnly&&products.length){
        // Sales gets each cover with the list (front white variant photo first, else the first product image) instead of one detail request per row. The read role cannot see images, so a read-only transaction uses the catalog role that can.
        await client.query("set transaction read only");await client.query("reset role");await client.query("set local role weavelink_catalog_writer");
        const covers=await client.query<{product_id:string;asset_id:string|null}>(`select p.product_id,coalesce(
          (select vi.asset_id from app_private.product_variant_images vi join app_private.assets using(asset_id) join app_private.material_profiles mp using(material_profile_id) where vi.product_id=p.product_id order by vi.side<>'Front',vi.color_name<>'White',vi.color_name,mp.material_label limit 1),
          (select i.asset_id from app_private.product_images i join app_private.assets using(asset_id) join app_private.product_versions v using(product_version_id) where v.product_id=p.product_id and v.version=p.current_version order by i.display_order limit 1)) as asset_id
          from app_private.products p where p.product_id=any($1::uuid[]) and p.status='Published'`,[products.map(p=>p.product_id)]);
        const byId=new Map(covers.rows.map(r=>[r.product_id,r.asset_id]));
        for(const p of products)p.cover_asset_id=byId.get(p.product_id)??null;
      }
      return Response.json({products,total:Number(count.rows[0].total),page,pageSize,status_counts:statusCounts,categories},{headers});
    });
  } catch { return failure(503,"CATALOG_UNAVAILABLE","Products are temporarily unavailable."); }
}
