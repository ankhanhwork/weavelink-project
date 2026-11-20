import { notFound } from "next/navigation";
import { readProduct, readStyleMaterials } from "../../../lib/catalog-query";
import { displayName } from "../../../lib/catalog-styles";
import {Copilot} from "../../catalog/copilot";
import {ProductEntry} from './entry';
import {DesignEntryLink} from './design-link';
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
        <p className="detail-meta">{product.category}</p>
        <h1 id="product-name">{shownName}</h1>
        <p className="detail-price"><span>Base price</span> {price(product.base_unit_price_vnd)} <small>per garment</small></p>
        {product.description && <p className="detail-description">{product.description}</p>}
        <section className="detail-tiers" aria-labelledby="pricing-title"><h2 id="pricing-title">Quantity pricing</h2>
        {product.tiers.length ? <div className="detail-table-wrap"><table className="detail-table"><thead><tr><th scope="col">Quantity</th><th scope="col">Price per garment</th></tr></thead><tbody>{product.tiers.map((tier:{from:number;to:number|null;unit_price_vnd:number}) => <tr key={tier.from}><td>{tier.to === null ? `${tier.from}+` : `${tier.from}–${tier.to}`}</td><td>{price(tier.unit_price_vnd)}</td></tr>)}</tbody></table></div> : <p className="detail-empty">No quantity pricing specified.</p>}
        </section>
        <dl className="detail-facts">
          <div><dt>Available sizes</dt><dd>{product.sizes.length ? product.sizes.join(" · ") : "Not specified"}</dd></div>
          <div><dt>Available colors</dt><dd>{product.colors.length ? product.colors.join(" · ") : "Not specified"}</dd></div>
          <div><dt>Minimum order</dt><dd>{product.min_order_quantity} garments</dd></div>
          <div><dt>Maximum per order</dt><dd>{product.max_units_per_order} garments</dd></div>
        </dl>
        <p className="detail-notice"><strong>Made to order</strong><br />This is a configurable garment base. Pricing can vary by quantity and options.</p>
        <ul className="detail-assurance" aria-label="How your order works"><li>Physical sample approved by you before production</li><li>Clear contract signed before any deposit</li><li>Deposit to start, balance after delivery</li></ul>
        <div className="detail-cta">
        <DesignEntryLink productId={product.product_id} trackingEnabled={process.env.ANALYTICS_JOURNEY_TRACKING_ENABLED==='true'} href={`/designs/new?${new URLSearchParams({product_id:product.product_id,return_to:`/products/${product.product_id}${back.size?`?${back}`:""}`})}`}/>
        <p><a className="detail-service-link" href={`/design-requests/new?product_id=${product.product_id}`}>Request design service</a></p>
        </div>
        {/* AI help sits with the buying actions, as secondary tools under the main CTAs. */}
        <div className="detail-ai"><Copilot products={[{product_id:product.product_id,name:product.name,branch:product.branch}]} anchor={{product_id:product.product_id,name:product.name,branch:product.branch}}/></div>
      </section>
    </div>
    <div className="detail-panels">
      <details className="detail-panel detail-accordion" open><summary><span className="detail-kicker">PRODUCT OPTIONS</span><h2 id="materials-title">Materials and print options</h2></summary>
        <h3>Materials</h3>
        {styleMaterials.length ? <ul className="detail-list">{styleMaterials.map(item => <li key={item.material}><span>{item.material}</span><strong>{price(item.base_unit_price_vnd)}</strong></li>)}</ul> : product.materials.length ? <ul className="detail-list">{product.materials.map((item:{label:string;surcharge_vnd:number}) => <li key={item.label}><span>{item.label}</span><strong>{item.surcharge_vnd ? `+${price(item.surcharge_vnd)} / garment` : "No surcharge"}</strong></li>)}</ul> : <p className="detail-empty">No materials specified.</p>}
        {styleMaterials.length > 0 && <p className="detail-hint">Base price per garment for each material of this style. Choose the material in Customize.</p>}
        <h3>Customization options</h3>
        {product.options.length ? <ul className="detail-list">{product.options.map((item:{type:string;value:string;surcharge_vnd:number}) => <li key={`${item.type}:${item.value}`}><span>{item.value}</span><strong>{item.surcharge_vnd ? `+${price(item.surcharge_vnd)} / garment` : "No surcharge"}</strong></li>)}</ul> : <p className="detail-empty">No customization options specified.</p>}
      </details>
    </div>
  </main>;
}
