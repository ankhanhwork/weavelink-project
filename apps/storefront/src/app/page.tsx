import {readCatalog} from "../lib/catalog-query";
export const dynamic="force-dynamic";
export default async function Home() {
  let catalog:Awaited<ReturnType<typeof readCatalog>>|undefined;
  try{catalog=await readCatalog(new URLSearchParams("page_size=4"));}catch{}
  return (
    <main className="info-page home-page">
      <p className="eyebrow">WEAVELINK · STOREFRONT</p>
      <h1>Made for your next idea.</h1>
      <p>
        A place to explore garment bases, develop your designs and follow your
        made-to-order journey.
      </p>
      <p className="status"><a href="/catalog">Explore the catalog →</a></p>
      <section className="home-process"><h2>Your made-to-order journey</h2><ol><li>Choose a configurable garment base and prepare your design.</li><li>Approve the digital design, then receive and approve the physical sample.</li><li>Sign the contract and pay the deposit.</li><li>Production and delivery, followed by the balance payment.</li></ol></section>
      <section><h2>Published garment bases</h2>{!catalog?<p role="status">The catalog is temporarily unavailable. <a href="/catalog">Retry catalog</a></p>:!catalog.total?<p>No Published products are available yet.</p>:<div className="product-grid">{catalog.suggestions.map(p=><article className="product-card" key={p.product_id}><a href={`/products/${p.product_id}`} className="product-image">{p.image_id&&<img src={`/api/catalog/images/${p.image_id}`} alt=""/>}{p.image_is_demo===true&&<span className="demo-label">Demo illustration</span>}</a><div className="product-content"><h3><a href={`/products/${p.product_id}`}>{p.name}</a></h3><p>{p.base_unit_price_vnd.toLocaleString("vi-VN")} ₫ / garment</p><small>Made to order · MOQ {String(p.min_order_quantity)}</small></div></article>)}</div>}</section>
    </main>
  );
}
