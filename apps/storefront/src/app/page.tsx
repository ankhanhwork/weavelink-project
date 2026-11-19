import {readCatalog} from "../lib/catalog-query";
import {catalogImageSrc} from "../lib/catalog-presentation";
import {displayName} from "../lib/catalog-styles";

const steps=[
  {tag:"Design",actor:"You",title:"Customize design",body:<>Choose a <b>garment</b>, <b>colors and materials</b>, then add your <b>logo</b> and details.</>},
  {tag:"Mockup",actor:"You",title:"Approve digital design",body:<>Review the <b>digital mockup</b> and <b>confirm it</b> with our team.</>},
  {tag:"Sample",actor:"Dony & you",title:"Receive and approve sample",body:<>We send a <b>physical sample</b> for your review <b>before production</b>.</>},
  {tag:"Contract",actor:"You",title:"Sign contract and pay deposit",body:<>Review the <b>contract</b> and pay the <b>deposit</b> to begin production.</>},
  {tag:"Production",actor:"Dony",title:"Production and delivery",body:<>We <b>manufacture</b> your order and <b>deliver</b> it as agreed.</>},
  {tag:"Payment",actor:"You",title:"Confirm receipt and pay balance",body:<>After delivery, <b>confirm receipt</b> and pay any <b>remaining balance</b>.</>},
];
const categories=[{name:"T-shirts",value:"Thun"},{name:"Polo shirts",value:"Polo"},{name:"Uniform shirts",value:"Sơ mi"},{name:"Jackets",value:"Khoác"}];
function JourneyIcon({index}:{index:number}){
  const paths=["M4 5h16v11H4zM9 20h6m-3-4v4","m12 3 8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z m-3 9 2 2 4-5","M12 21V11m0 0-4 4m4-4 4 4M5 7l7-4 7 4-2 4h-3v3h-4v-3H7z","M6 3h9l4 4v14H6zM15 3v5h4m-9 4h6m-6 4h6","M3 18h18v3H3zm4 0V9h7v9m-4-9V6h7l3 3M6 12h2","m4 8 8-5 8 5-8 5zm0 0v9l8 4 8-4V8m-8 5v8"];
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={paths[index]}/></svg>;
}

export const dynamic="force-dynamic";
export default async function Home(){
  let catalog:Awaited<ReturnType<typeof readCatalog>>|undefined;
  try{catalog=await readCatalog(new URLSearchParams("page_size=100"));}catch{}
  const categoryProducts=catalog?categories.map(category=>({category,product:catalog.products.find(product=>product.category===category.value)})).filter(item=>item.product):[];
  // Featured garment bases, in this order: crew-neck tee, workwear shirt, band-collar polo, short-sleeve shirt. Falls back to the default suggestions if one is missing.
  const featuredSkus=["DEMO-TEE-001","DEMO-MFG04-WORK-01","DEMO-STYLE-POLO-BAND","DEMO-STYLE-SHIRT-SHORT"];
  const picked=catalog?featuredSkus.map(sku=>catalog.products.find(product=>product.sku===sku)).filter((product):product is NonNullable<typeof product>=>Boolean(product)):[];
  const featured=catalog?(picked.length===featuredSkus.length?picked:catalog.suggestions):[];
  return <main className="store-page home-page">
    <section className="home-hero"><div className="home-hero-copy"><p className="eyebrow">UNIFORM MANUFACTURING · HO CHI MINH CITY</p><h1>Made to order.<br/>Made with care.</h1><p className="home-hero-tagline">Custom uniforms for your team, from design to delivery.</p><p>Dony is a garment manufacturer in Bình Chánh, Ho Chi Minh City. We help businesses and organizations create custom uniforms with a focus on quality and reliable production.</p><a className="home-hero-action" href="/catalog">Browse catalog <span aria-hidden="true">→</span></a></div><img src="/images/dony-workshop-hero.png" alt="Garment makers sewing and inspecting workwear in a bright workshop"/></section>
    <section className="home-products"><div className="home-section-heading"><div><p className="catalog-kicker">EXPLORE GARMENT BASES</p><h2>Choose a product to customize</h2><p>Select a published garment base for your team.</p></div><a href="/catalog">View full catalog <span aria-hidden="true">→</span></a></div>{!catalog?<p role="status">The catalog is temporarily unavailable. <a href="/catalog">Browse catalog</a></p>:!catalog.suggestions.length?<p>No published products are available yet.</p>:<div className="product-grid">{featured.map(product=><article className="product-card" key={product.product_id}><a href={`/products/${product.product_id}`} className="product-image">{catalogImageSrc(product)&&<img src={catalogImageSrc(product)} alt={displayName(product.name)}/>}</a><div className="product-content"><small className="home-product-meta"><span>{product.category}</span></small><h3><a href={`/products/${product.product_id}`}>{displayName(product.name)}</a></h3><dl><div><dt>Material</dt><dd>{product.materials?.[0]??"See product details"}</dd></div><div><dt>Sizes</dt><dd>{product.sizes?.join("–")??"See product details"}</dd></div></dl><a className="home-customize" href={`/products/${product.product_id}`}>Customize <span aria-hidden="true">→</span></a></div></article>)}</div>}</section>
    <section className="home-process"><div className="section-heading"><p className="catalog-kicker">HOW IT WORKS</p><h2>From idea to uniform</h2><p>A clear process for made-to-order garments.</p></div><ol className="journey">{steps.map(({tag,actor,title,body},index)=><li key={title} className="journey-step"><span className="journey-dot" aria-hidden="true">{index+1}</span><div className="journey-card"><div className="journey-card-top"><span className="journey-icon"><JourneyIcon index={index}/></span><span className={`journey-actor${actor==="Dony"?" is-dony":actor==="You"?"":" is-shared"}`}>{actor}</span></div><p className="journey-tag">{tag}</p><h3>{title}</h3><p className="journey-body">{body}</p></div></li>)}</ol></section>
    {categoryProducts.length>0&&<section className="home-categories"><div className="section-heading"><p className="catalog-kicker">BROWSE BY CATEGORY</p><h2>Uniform solutions for every team</h2><p>Explore garment bases and customize them for your organization.</p></div><div className="category-grid">{categoryProducts.map(({category,product})=><a className="category-card" href={`/catalog?category=${encodeURIComponent(category.value)}`} key={category.value}><span className="category-image">{product&&catalogImageSrc(product)&&<img src={catalogImageSrc(product)} alt=""/>}</span><strong>{category.name}</strong><span aria-hidden="true">→</span></a>)}</div></section>}
    <section className="home-cta"><div><h2>Get started today</h2><p>Explore garment bases and create custom uniforms for your team.</p></div><a href="/catalog">Browse catalog <span aria-hidden="true">→</span></a></section>
  </main>;
}
