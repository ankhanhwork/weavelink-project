import { notFound } from "next/navigation";
import { readProduct, readStyleMaterials } from "../../../lib/catalog-query";
import { displayName } from "../../../lib/catalog-styles";
import {Copilot} from "../../catalog/copilot";
import {ProductEntry} from './entry';
import {DesignEntryLink} from './design-link';
import {MaterialPricing} from "./material-pricing";
import {printMethodLabel} from "../../../../../../packages/domain/catalog/print-rules";
export const metadata = { title: "WeaveLink | Product" };

export const dynamic = "force-dynamic";

export default async function ProductPage({ params, searchParams }: { params: Promise<{id:string}>; searchParams: Promise<Record<string,string|string[]|undefined>> }) {
  const product = await readProduct((await params).id);
  if (!product) notFound();
  const shownName = displayName(product.name);
  const styleMaterials = await readStyleMaterials(product.product_id);
  const search = await searchParams;
  const back = new URLSearchParams();
  for (const key of ["category", "scope", "sort", "page", "page_size", "q", "size", "color", "material", "min_price", "max_price"]) if (typeof search[key] === "string") back.set(key, search[key]);
  const catalogHref = `/catalog${back.size ? `?${back}` : ""}`;
  const price = (amount: number) => `${new Intl.NumberFormat("vi-VN").format(amount)} ₫`;
  // MFG-04 5.6.2: "From" is the cheapest tier plus the cheapest material surcharge.
  const tierPrices = product.tiers.map((t: {unit_price_vnd: number}) => t.unit_price_vnd), surcharges = product.materials.map((m: {surcharge_vnd: number}) => m.surcharge_vnd);
  const lowest = tierPrices.length ? Math.min(...tierPrices) + (surcharges.length ? Math.min(...surcharges) : 0) : null;

  return <main className="catalog-page detail-page">
    {process.env.ANALYTICS_ENTRY_TRACKING_ENABLED==='true'&&<ProductEntry productId={product.product_id}/>}
    <nav className="catalog-breadcrumb detail-breadcrumb" aria-label="Breadcrumb">
      <a href="/">Home</a><span aria-hidden="true">/</span><a href={catalogHref}>Catalog</a><span aria-hidden="true">/</span><span aria-current="page">{shownName}</span>
    </nav>
    <a className="detail-back" href={catalogHref}>← Back to results</a>
    <div className="product-detail">
      <div className="detail-visual">
        {product.catalog_image_url ? <img className="detail-image" src={product.catalog_image_url} alt={product.name} /> : product.safe_image_ids[0] ? <img className="detail-image" src={`/api/catalog/images/${product.safe_image_ids[0]}`} alt={`${product.demo_image_ids.includes(product.safe_image_ids[0])?"Demo illustration of ":""}${product.name}`} /> : <div className="detail-image detail-image-empty">Image unavailable</div>}
        {!product.catalog_image_url&&product.demo_image_ids.includes(product.safe_image_ids[0]) && <span className="demo-label">Demo illustration</span>}
      </div>
      <section className="detail-summary" aria-labelledby="product-name">
        <p className="detail-meta">{product.subcategory??product.category}</p>
        <h1 id="product-name">{shownName}</h1>
        {lowest!==null&&<p className="detail-price"><span>From</span> {price(lowest)} <small>per garment · reference price</small></p>}
        {product.description && <p className="detail-description">{product.description}</p>}
        <MaterialPricing materials={product.materials} tiers={product.tiers} moq={product.min_order_quantity} maxUnits={product.max_units_per_order} rules={product.print_rules} fallbackColors={product.colors}/>
        <dl className="detail-facts">
          <div><dt>Available sizes</dt><dd>{product.sizes.length ? product.sizes.join(" · ") : "Not specified"}</dd></div>
          {product.industries.length>0&&<div><dt>Suited to</dt><dd>{product.industries.join(" · ")}</dd></div>}
          <div><dt>Minimum order</dt><dd>{product.min_order_quantity} garments</dd></div>
          <div><dt>Maximum per order</dt><dd>{product.max_units_per_order} garments</dd></div>
        </dl>
        {product.size_chart&&<details className="detail-size-chart"><summary>Size chart ({product.size_chart.unit})</summary><div className="detail-table-wrap"><table className="detail-table"><thead><tr>{Object.keys(product.size_chart.measurements_json[0]??{}).map((k:string)=><th scope="col" key={k}>{k}</th>)}</tr></thead><tbody>{product.size_chart.measurements_json.map((row:Record<string,string|number>,i:number)=><tr key={i}>{Object.values(row).map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div>{product.size_chart.tolerance&&<p className="detail-hint">Tolerance: {product.size_chart.tolerance}</p>}</details>}
        <p className="detail-notice"><strong>Made to order</strong><br />This is a configurable garment base. Pricing can vary by quantity and options.</p>
        <ul className="detail-assurance" aria-label="How your order works"><li>Physical sample approved by you before production</li><li>Clear contract signed before any deposit</li><li>Deposit to start, balance after delivery</li></ul>
        <div className="detail-cta">
        <DesignEntryLink productId={product.product_id} trackingEnabled={process.env.ANALYTICS_JOURNEY_TRACKING_ENABLED==='true'} href={`/designs/new?${new URLSearchParams({product_id:product.product_id,return_to:`/products/${product.product_id}${back.size?`?${back}`:""}`})}`}/>
        <p><a className="detail-service-link" href={`/design-requests/new?product_id=${product.product_id}`}>Request design service</a></p>
        </div>
      </section>
    </div>
    <Copilot products={[{product_id:product.product_id,name:product.name,branch:product.branch}]} anchor={{product_id:product.product_id,name:product.name,branch:product.branch}}/>
    <div className="detail-panels">
      <details className="detail-panel detail-accordion" open><summary><span className="detail-kicker">PRODUCT OPTIONS</span><h2 id="materials-title">Materials and print options</h2></summary>
        <h3>Materials</h3>
        {styleMaterials.length ? <ul className="detail-list">{styleMaterials.map(item => <li key={item.material}><span>{item.material}</span><strong>{price(item.base_unit_price_vnd)}</strong></li>)}</ul> : product.materials.length ? <ul className="detail-list">{product.materials.map((item:{label:string;surcharge_vnd:number}) => <li key={item.label}><span>{item.label}</span><strong>{item.surcharge_vnd ? `+${price(item.surcharge_vnd)} / garment` : "No surcharge"}</strong></li>)}</ul> : <p className="detail-empty">No materials specified.</p>}
        {styleMaterials.length > 0 && <p className="detail-hint">Base price per garment for each material of this style. Choose the material in Customize.</p>}
        <h3>Customization options</h3>
        {product.options.length ? <ul className="detail-list">{product.options.map((item:{type:string;value:string;surcharge_vnd:number;method:string|null;code:string|null}) => <li key={`${item.type}:${item.value}:${item.code??item.method}`}><span>{item.type==="PrintSide"&&item.method?`${printMethodLabel({code:item.code,name:item.method})} · ${item.value}`:item.value}</span><strong>{item.surcharge_vnd ? `+${price(item.surcharge_vnd)} / garment` : "No surcharge"}</strong></li>)}</ul> : <p className="detail-empty">No customization options specified.</p>}
      </details>
    </div>
  </main>;
}
