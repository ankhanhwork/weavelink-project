import { notFound } from "next/navigation";
import { readProduct } from "../../../lib/catalog-query";

export const dynamic="force-dynamic";
export default async function ProductPage({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  const product=await readProduct((await params).id);
  if(!product) notFound();
  const search=await searchParams;
  const back=new URLSearchParams();
  for(const key of ["category","sort","page","page_size"]) if(typeof search[key]==="string") back.set(key,search[key]);
  const price=(amount:number)=>new Intl.NumberFormat("vi-VN").format(amount)+" VND";
  return <main className="catalog-page"><a href={`/catalog${back.size?`?${back}`:""}`}>← Back to catalog</a>
    <div className="product-detail"><div>{product.safe_image_ids[0]&&<img className="detail-image" src={`/api/catalog/images/${product.safe_image_ids[0]}`} alt={`Demo illustration of ${product.name}`} />}
      <p className="demo-label">Demo illustration</p></div><div><p className="eyebrow">{product.category} · {product.sku}</p><h1>{product.name}</h1>
      <p>{product.description}</p><p><strong>{price(product.base_unit_price_vnd)} / garment</strong></p>
      <p>Made to order · Minimum {product.min_order_quantity} · Maximum {product.max_units_per_order} per order</p>
      <h2>Sizes</h2><p>{product.sizes.join(", ")}</p><h2>Colors</h2><p>{product.colors.join(", ")}</p>
      <h2>Materials</h2><ul>{product.materials.map((item:{label:string;surcharge_vnd:number})=><li key={item.label}>{item.label} {item.surcharge_vnd?`(+${price(item.surcharge_vnd)} / garment)`:""}</li>)}</ul>
      <h2>Customization options</h2><ul>{product.options.map((item:{type:string;value:string;surcharge_vnd:number})=><li key={`${item.type}:${item.value}`}>{item.value} {item.surcharge_vnd?`(+${price(item.surcharge_vnd)} / garment)`:""}</li>)}</ul>
      <h2>Quantity pricing</h2><ul>{product.tiers.map((tier:{from:number;to:number|null;unit_price_vnd:number})=><li key={tier.from}>{tier.from}–{tier.to??"+"}: {price(tier.unit_price_vnd)} / garment</li>)}</ul>
    </div></div>
  </main>;
}
