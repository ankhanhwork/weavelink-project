import {CopilotCompareButton} from "../../catalog/copilot";
import {Breadcrumbs} from "../../breadcrumbs";
import { notFound } from "next/navigation";
import { readProduct, readStyleMaterials } from "../../../lib/catalog-query";
import { displayName } from "../../../lib/catalog-styles";
import {ProductEntry} from './entry';
import {DesignEntryLink} from './design-link';
import {SavedDesignLink} from './saved-design-link';
import {MaterialPricing} from "./material-pricing";
import {ModelPhotos,StickySummary,VariantGallery} from "./variant-view";
import {printMethodLabel} from "../../../../../../packages/domain/catalog/print-rules";
import {priceSummary} from "../../../../../../packages/domain/catalog/pricing";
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
  // MFG-04 5.6.2 / S14: same "From" as the catalog card (MOQ tier + cheapest material) and the lowest price a larger order reaches.
  const surcharges = product.materials.map((m: {surcharge_vnd: number}) => m.surcharge_vnd);
  const baseImage = product.catalog_image_url ?? (product.safe_image_ids[0] ? `/api/catalog/images/${product.safe_image_ids[0]}` : null);
  const customizeHref = `/designs/new?${new URLSearchParams({product_id:product.product_id,return_to:`/products/${product.product_id}${back.size?`?${back}`:""}`})}`;
  type Mat={label:string;cotton_pct:number|null;polyester_pct:number|null;gsm:number|null;weave:string|null;pros:string[]|null;cons:string[]|null;scores:Record<string,number|null>};
  const materials = product.materials as Mat[];
  const criteria:[string,string][] = [["breathability","Breathability"],["wash_durability","Wash durability"],["wrinkle_resistance","Wrinkle resistance"],["abrasion_resistance","Abrasion resistance"]];
  // The colour chosen in the Catalog showroom opens here too, when a fabric of this product offers it.
  const firstColours = (product.materials[0]?.colors ?? []).map((c: {name: string}) => c.name) as string[];
  const offered = firstColours.length ? firstColours : product.colors as string[];
  const initialColour = offered.find(c => c === search.tone) ?? offered[0] ?? "";
  const summary = priceSummary(product.tiers, surcharges, product.min_order_quantity);

  return <main className="catalog-page detail-page pd-page">
    <style href="page-transition" precedence="high">{"@view-transition{navigation:auto}"}</style>
    {process.env.ANALYTICS_ENTRY_TRACKING_ENABLED==='true'&&<ProductEntry productId={product.product_id}/>}
    <Breadcrumbs trail={[["Catalog",catalogHref],[shownName]]}/>
    <div className="product-detail">
      <div className="detail-visual">
        <VariantGallery base={baseImage} alt={shownName} images={product.variant_images} materials={product.materials.map((m:{label:string})=>m.label)} style={product.subcategory_code} initialColour={initialColour}/>
      </div>
      <section className="detail-summary" aria-labelledby="product-name">
        <p className="detail-meta">{product.subcategory??product.category}</p>
        <h1 id="product-name">{shownName}</h1>
        {summary&&<p className="detail-price"><span>From</span> {price(summary.from)} <small>per garment · reference price</small>{summary.best<summary.from&&<small className="detail-price-best"><span>{price(summary.best)}</span> <span>from</span> <span>{summary.best_qty}</span> <span>garments · excluding printing</span></small>}</p>}
        {product.description && <p className="detail-description">{product.description}</p>}
        <MaterialPricing materials={product.materials} tiers={product.tiers} moq={product.min_order_quantity} maxUnits={product.max_units_per_order} rules={product.print_rules} fallbackColors={product.colors} initialColour={initialColour}>
        <div className="detail-cta">
        <DesignEntryLink productId={product.product_id} trackingEnabled={process.env.ANALYTICS_JOURNEY_TRACKING_ENABLED==='true'} href={`/designs/new?${new URLSearchParams({product_id:product.product_id,return_to:`/products/${product.product_id}${back.size?`?${back}`:""}`})}`}/>
        <SavedDesignLink productId={product.product_id}/>
        <p><a className="detail-service-link" href={`/design-requests/new?product_id=${product.product_id}`}>Request design service</a></p>
        </div>
        </MaterialPricing>
        <p className="detail-notice"><strong>Made to order</strong><br />This is a configurable garment base. Pricing can vary by quantity and options.</p>
        <ul className="detail-assurance" aria-label="How your order works"><li>Physical sample approved by you before production</li><li>Clear contract signed before any deposit</li><li>Deposit to start, balance after delivery</li></ul>
      </section>
    </div>
    <p className="detail-compare-link"><CopilotCompareButton productId={product.product_id} /></p>
    {/* S15 (2026-11-23): Coolmate-style detail sections built only from stored catalogue data. */}
    <div className="detail-sections">
      <details className="detail-section" open><summary><h2>Highlights</h2></summary>
        <ul className="detail-highlights">{materials.map(m=><li key={m.label}><strong>{m.label}</strong>
          <dl className="hl-scores">{criteria.filter(([k])=>m.scores?.[k]).map(([k,l])=><div key={k}><dt>{l}</dt><dd aria-label={`${m.scores[k]} out of 5`}><span aria-hidden="true">{[1,2,3,4,5].map(n=><i key={n} className={n<=Number(m.scores[k])?"on":undefined}/>)}</span><b aria-hidden="true">{m.scores[k]}/5</b></dd></div>)}</dl>
          {(m.pros??[]).length>0&&<ul className="hl-pros">{(m.pros??[]).map(x=><li key={x}>{x}</li>)}</ul>}</li>)}</ul>
      </details>
      <details className="detail-section"><summary><h2>Style &amp; features</h2></summary>
        <dl className="detail-facts">
          {product.subcategory&&<div><dt>Type</dt><dd>{product.subcategory}</dd></div>}
          {product.collar_style&&<div><dt>Collar</dt><dd>{product.collar_style}</dd></div>}
          {product.sleeve_style&&<div><dt>Sleeve</dt><dd>{product.sleeve_style}</dd></div>}
          <div><dt>Gender</dt><dd>{({unisex:"Unisex",male:"Men",female:"Women"} as Record<string,string>)[product.audience??"unisex"]??"Unisex"}</dd></div>
          <div><dt>Available sizes</dt><dd>{product.sizes.join(" · ")||"—"}</dd></div>
          {product.industries.length>0&&<div><dt>Fit for</dt><dd>{product.industries.join(" · ")}</dd></div>}
          <div><dt>Minimum order</dt><dd>{product.min_order_quantity} garments</dd></div>
          <div><dt>Maximum per order</dt><dd>{product.max_units_per_order} garments</dd></div>
        </dl>
      </details>
      <details className="detail-section"><summary><h2>Fabric &amp; care</h2></summary>
        {materials.map(m=><div className="detail-fabric" key={m.label}><h3>{m.label}</h3><dl className="detail-facts">
          {m.cotton_pct!==null&&m.polyester_pct!==null&&<div><dt>Composition</dt><dd>{m.cotton_pct}% cotton · {m.polyester_pct}% polyester</dd></div>}
          {m.weave&&<div><dt>Weave</dt><dd>{m.weave}</dd></div>}
          {m.gsm&&<div><dt>Weight</dt><dd>{m.gsm} gsm</dd></div>}
          {(m.pros??[]).length>0&&<div><dt>Pros</dt><dd>{m.pros!.join(" · ")}</dd></div>}
          {(m.cons??[]).length>0&&<div><dt>Cons</dt><dd>{m.cons!.join(" · ")}</dd></div>}
        </dl></div>)}
      </details>
      <details className="detail-section"><summary><h2>Printing &amp; embroidery</h2></summary>
        {product.options.length ? <ul className="detail-list">{product.options.map((item:{type:string;value:string;surcharge_vnd:number;method:string|null;code:string|null}) => <li key={`${item.type}:${item.value}:${item.code??item.method}`}><span>{item.type==="PrintSide"&&item.method?`${printMethodLabel({code:item.code,name:item.method})} · ${item.value}`:item.value}</span><strong>{item.surcharge_vnd ? `+${price(item.surcharge_vnd)} / garment` : "No surcharge"}</strong></li>)}</ul> : <p className="detail-empty">No customization options specified.</p>}
      </details>
      <details className="detail-section" id="size-guide"><summary><h2>Size guide</h2></summary>
        {product.size_chart?<div className="detail-table-wrap"><table className="detail-table"><thead><tr>{Object.keys(product.size_chart.measurements_json[0]??{}).map((k:string)=><th scope="col" key={k}>{k}</th>)}</tr></thead><tbody>{product.size_chart.measurements_json.map((row:Record<string,string|number>,i:number)=><tr key={i}>{Object.values(row).map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div>
          :<p className="detail-empty">Sizes {product.sizes.join(" · ")}. Dony confirms measurements with your sample.</p>}
      </details>
    </div>
    <ModelPhotos name={shownName} images={product.model_images}/>
    <StickySummary name={shownName} thumb={baseImage} price={summary?price(summary.from):null} sizes={product.sizes} customizeHref={customizeHref}/>
  </main>;
}
