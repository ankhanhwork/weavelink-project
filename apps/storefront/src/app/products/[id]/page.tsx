import {CopilotCompareButton} from "../../catalog/copilot";
import {Breadcrumbs} from "../../breadcrumbs";
import { notFound } from "next/navigation";
import {cookies} from "next/headers";
import {LANG_COOKIE,toLang} from "@weavelink/auth/language";
import { readProduct } from "../../../lib/catalog-query";
import { displayName } from "../../../lib/catalog-styles";
import {ProductEntry} from './entry';
import {DesignEntryLink} from './design-link';
import {SavedDesignLink} from './saved-design-link';
import {sideLabel} from "./detail-labels";
import {MaterialPricing} from "./material-pricing";
import {ModelPhotos,StickySummary,VariantGallery} from "./variant-view";
import {printMethodLabel} from "../../../../../../packages/domain/catalog/print-rules";
import {priceSummary} from "../../../../../../packages/domain/catalog/pricing";
export const metadata = { title: "WeaveLink | Product" };

export const dynamic = "force-dynamic";

const sizeHeaders: Record<string,string> = {
  Size: "Kích cỡ",
  Chest: "Vòng ngực",
  Length: "Chiều dài",
  Sleeve: "Dài tay",
  Circumference: "Chu vi",
};

export default async function ProductPage({ params, searchParams }: { params: Promise<{id:string}>; searchParams: Promise<Record<string,string|string[]|undefined>> }) {
  const lang = toLang((await cookies()).get(LANG_COOKIE)?.value);
  const sizeLabel = (v: string | number) => lang==="vi"&&typeof v==="string"
    ? v.replaceAll("Free size","Một cỡ").replaceAll("(adjustable)","(điều chỉnh được)")
    : v;
  const product = await readProduct((await params).id,lang);
  if (!product) notFound();
  const shownName = displayName(product.name);
  const search = await searchParams;
  const back = new URLSearchParams();
  for (const key of ["category", "scope", "sort", "page", "page_size", "q", "size", "color", "material", "min_price", "max_price"]) if (typeof search[key] === "string") back.set(key, search[key]);
  const catalogHref = `/catalog${back.size ? `?${back}` : ""}`;
  const price = (amount: number) => `${new Intl.NumberFormat("vi-VN").format(amount)} ₫`;
  // MFG-04 5.6.2 / S14: same "From" as the catalog card (MOQ tier + cheapest material) and the lowest price a larger order reaches.
  const surcharges = product.materials.map((m: {surcharge_vnd: number}) => m.surcharge_vnd);
  const baseImage = product.catalog_image_url ?? (product.safe_image_ids[0] ? `/api/catalog/images/${product.safe_image_ids[0]}` : null);
  const customizeHref = `/designs/new?${new URLSearchParams({product_id:product.product_id,return_to:`/products/${product.product_id}${back.size?`?${back}`:""}`})}`;
  type Mat={label:string;display_label:string;cotton_pct:number|null;polyester_pct:number|null;gsm:number|null;weave:string|null;pros:string[]|null;cons:string[]|null;scores:Record<string,number|null>};
  const materials = product.materials as Mat[];
  const materialNames = Object.fromEntries(materials.map(m=>[m.label,m.display_label]));
  const criteria = [["breathability","Breathability","Độ thoáng khí"],["wash_durability","Wash durability","Độ bền khi giặt"],["wrinkle_resistance","Wrinkle resistance","Khả năng chống nhăn"],["abrasion_resistance","Abrasion resistance","Khả năng chống mài mòn"]];
  // The colour chosen in the Catalog showroom opens here too, when a fabric of this product offers it.
  const firstColours = (product.materials[0]?.colors ?? []).map((c: {name: string}) => c.name) as string[];
  const offered = firstColours.length ? firstColours : product.colors as string[];
  const initialColour = offered.find(c => c === search.tone) ?? offered[0] ?? "";
  const summary = priceSummary(product.tiers, surcharges, product.min_order_quantity);

  return <main className="catalog-page detail-page pd-page">
    <style href="page-transition" precedence="high">{"@view-transition{navigation:auto}"}</style>
    {process.env.ANALYTICS_ENTRY_TRACKING_ENABLED==='true'&&<ProductEntry productId={product.product_id}/>}
    <Breadcrumbs lang={lang} trail={[[lang==="vi"?"Danh mục":"Catalog",catalogHref],[shownName]]}/>
    <div className="product-detail">
      <div className="detail-visual">
        <VariantGallery lang={lang} base={baseImage} alt={shownName} images={product.variant_images} materials={product.materials.map((m:{label:string})=>m.label)} materialNames={materialNames} style={product.subcategory_code} initialColour={initialColour}/>
      </div>
      <section className="detail-summary" aria-labelledby="product-name">
        <p className="detail-meta">{product.subcategory??product.category}</p>
        <h1 id="product-name">{shownName}</h1>
        {summary&&<p className="detail-price"><span>{lang==="vi"?'Từ':'From'}</span> {price(summary.from)} <small>{lang==="vi"?'mỗi sản phẩm · giá tham khảo':'per garment · reference price'}</small>{summary.best<summary.from&&<small className="detail-price-best"><span>{price(summary.best)}</span> <span>{lang==="vi"?'từ':'from'}</span> <span>{summary.best_qty}</span> <span>{lang==="vi"?'sản phẩm · chưa gồm in/thêu':'garments · excluding printing'}</span></small>}</p>}
        {product.description && <p className="detail-description">{product.description}</p>}
        <MaterialPricing lang={lang} materials={product.materials} tiers={product.tiers} moq={product.min_order_quantity} maxUnits={product.max_units_per_order} rules={product.print_rules} fallbackColors={product.colors} initialColour={initialColour}>
        <div className="detail-cta">
        <DesignEntryLink lang={lang} productId={product.product_id} trackingEnabled={process.env.ANALYTICS_JOURNEY_TRACKING_ENABLED==='true'} href={`/designs/new?${new URLSearchParams({product_id:product.product_id,return_to:`/products/${product.product_id}${back.size?`?${back}`:""}`})}`}/>
        <SavedDesignLink lang={lang} productId={product.product_id}/>
        <p><a className="detail-service-link" href={`/design-requests/new?product_id=${product.product_id}`}>{lang==="vi"?'Yêu cầu dịch vụ thiết kế':'Request design service'}</a></p>
        </div>
        </MaterialPricing>
        <p className="detail-notice"><strong>{lang==="vi"?'May theo đơn':'Made to order'}</strong><br />{lang==="vi"?"Bạn có thể tùy chỉnh mẫu sản phẩm này. Giá có thể thay đổi theo số lượng và tùy chọn.":"This is a configurable garment base. Pricing can vary by quantity and options."}</p>
        <ul className="detail-assurance" aria-label={lang==="vi"?"Quy trình đặt hàng":"How your order works"}><li>{lang==="vi"?'Bạn duyệt mẫu thực tế trước khi sản xuất':'Physical sample approved by you before production'}</li><li>{lang==="vi"?'Ký hợp đồng trước khi đặt cọc':'Clear contract signed before any deposit'}</li><li>{lang==="vi"?'Đặt cọc để bắt đầu, thanh toán phần còn lại sau khi giao hàng':'Deposit to start, balance after delivery'}</li></ul>
      </section>
    </div>
    <p className="detail-compare-link"><CopilotCompareButton lang={lang} productId={product.product_id} /></p>
    {/* S15 (2026-11-23): Coolmate-style detail sections built only from stored catalogue data. */}
    <div className="detail-sections">
      <details className="detail-section" open><summary><h2>{lang==="vi"?'Điểm nổi bật':'Highlights'}</h2></summary>
        <ul className="detail-highlights">{materials.map(m=><li key={m.label}><strong>{m.display_label}</strong>
          <dl className="hl-scores">{criteria.filter(([k])=>m.scores?.[k]).map(([k,en,vi])=><div key={k}><dt>{lang==="vi"?vi:en}</dt><dd><span className="visually-hidden">{`${m.scores[k]} ${lang==="vi"?"trên":"out of"} 5`}</span><span aria-hidden="true">{[1,2,3,4,5].map(n=><i key={n} className={n<=Number(m.scores[k])?"on":undefined}/>)}</span><b aria-hidden="true">{m.scores[k]}/5</b></dd></div>)}</dl>
          {(m.pros??[]).length>0&&<ul className="hl-pros">{(m.pros??[]).map(x=><li key={x}>{x}</li>)}</ul>}</li>)}</ul>
      </details>
      <details className="detail-section"><summary><h2>{lang==="vi"?'Kiểu dáng & tính năng':'Style & features'}</h2></summary>
        <dl className="detail-facts">
          {product.subcategory&&<div><dt>{lang==="vi"?'Loại':'Type'}</dt><dd>{product.subcategory}</dd></div>}
          {product.collar_style&&<div><dt>{lang==="vi"?'Cổ áo':'Collar'}</dt><dd>{product.collar_style}</dd></div>}
          {product.sleeve_style&&<div><dt>{lang==="vi"?'Tay áo':'Sleeve'}</dt><dd>{product.sleeve_style}</dd></div>}
          <div><dt>{lang==="vi"?'Giới tính':'Gender'}</dt><dd>{({unisex:lang==="vi"?"Nam và nữ":"Unisex",male:lang==="vi"?"Nam":"Men",female:lang==="vi"?"Nữ":"Women"} as Record<string,string>)[product.audience??"unisex"]??(lang==="vi"?"Nam và nữ":"Unisex")}</dd></div>
          <div><dt>{lang==="vi"?'Kích cỡ có sẵn':'Available sizes'}</dt><dd>{product.sizes.map(sizeLabel).join(" · ")||"—"}</dd></div>
          {product.industries.length>0&&<div><dt>{lang==="vi"?'Phù hợp với':'Fit for'}</dt><dd>{product.industries.join(" · ")}</dd></div>}
          <div><dt>{lang==="vi"?'Đơn tối thiểu':'Minimum order'}</dt><dd>{product.min_order_quantity} {lang==="vi"?"sản phẩm":"garments"}</dd></div>
          <div><dt>{lang==="vi"?'Tối đa mỗi đơn':'Maximum per order'}</dt><dd>{product.max_units_per_order} {lang==="vi"?"sản phẩm":"garments"}</dd></div>
        </dl>
      </details>
      <details className="detail-section"><summary><h2>{lang==="vi"?'Chất liệu & bảo quản':'Fabric & care'}</h2></summary>
        {materials.map(m=><div className="detail-fabric" key={m.label}><h3>{m.display_label}</h3><dl className="detail-facts">
          {m.cotton_pct!==null&&m.polyester_pct!==null&&<div><dt>{lang==="vi"?'Thành phần':'Composition'}</dt><dd>{m.cotton_pct}% cotton · {m.polyester_pct}% polyester</dd></div>}
          {m.weave&&<div><dt>{lang==="vi"?'Kiểu dệt':'Weave'}</dt><dd>{m.weave}</dd></div>}
          {m.gsm&&<div><dt>{lang==="vi"?'Định lượng':'Weight'}</dt><dd>{m.gsm} gsm</dd></div>}
          {(m.pros??[]).length>0&&<div><dt>{lang==="vi"?'Ưu điểm':'Pros'}</dt><dd>{m.pros!.join(" · ")}</dd></div>}
          {(m.cons??[]).length>0&&<div><dt>{lang==="vi"?'Nhược điểm':'Cons'}</dt><dd>{m.cons!.join(" · ")}</dd></div>}
        </dl></div>)}
      </details>
      <details className="detail-section"><summary><h2>{lang==="vi"?'In & thêu':'Printing & embroidery'}</h2></summary>
        {product.options.length ? <ul className="detail-list">{product.options.map((item:{type:string;value:string;surcharge_vnd:number;method:string|null;code:string|null}) => <li key={`${item.type}:${item.value}:${item.code??item.method}`}><span>{item.type==="PrintSide"&&item.method?`${printMethodLabel({code:item.code,name:item.method},lang)} · ${sideLabel(item.value,lang)}`:sideLabel(item.value,lang)}</span><strong>{item.surcharge_vnd ? `+${price(item.surcharge_vnd)} / ${lang==="vi"?"sản phẩm":"garment"}` : lang==="vi"?"Không phụ phí":"No surcharge"}</strong></li>)}</ul> : <p className="detail-empty">{lang==="vi"?'Chưa có tùy chọn in hoặc thêu.':'No customization options specified.'}</p>}
      </details>
      <details className="detail-section" id="size-guide"><summary><h2>{lang==="vi"?'Bảng size':'Size guide'}</h2></summary>
        {product.size_chart?<div className="detail-table-wrap"><table className="detail-table"><thead><tr>{Object.keys(product.size_chart.measurements_json[0]??{}).map((k:string)=><th scope="col" key={k}>{lang==="vi"?sizeHeaders[k]??k:k}</th>)}</tr></thead><tbody>{product.size_chart.measurements_json.map((row:Record<string,string|number>,i:number)=><tr key={i}>{Object.values(row).map((v,j)=><td key={j}>{sizeLabel(v)}</td>)}</tr>)}</tbody></table></div>
          :<p className="detail-empty">{lang==="vi"?"Kích cỡ":"Sizes"} {product.sizes.map(sizeLabel).join(" · ")}. {lang==="vi"?"Dony xác nhận số đo khi bạn duyệt mẫu.":"Dony confirms measurements with your sample."}</p>}
      </details>
    </div>
    <ModelPhotos lang={lang} name={shownName} images={product.model_images}/>
    <StickySummary lang={lang} materialNames={materialNames} name={shownName} thumb={baseImage} price={summary?price(summary.from):null} sizes={product.sizes.map((size:string)=>String(sizeLabel(size)))} customizeHref={customizeHref}/>
  </main>;
}
