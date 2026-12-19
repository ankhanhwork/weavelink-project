"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import {ProductFinder} from "./product-finder";
import {CopilotCompareButton} from "./copilot";
import {SCENES,cutout,hangOffset,toScene} from "../../lib/showroom";
import type {Scene} from "../../lib/showroom";

type Product = {subcategory?:string|null;subcategory_code?:string|null;category_code?:string|null;colors:string[];style_name?:string;variant_count?:number;price_from?:number;price_best?:number;best_qty?:number;style_materials?:string[];product_id:string; name:string; sku:string; category:string; branch:string; base_unit_price_vnd:number; min_order_quantity:number; sizes:string[]; materials:string[]; image_id:string|null;image_is_demo:boolean;catalog_image_url?:string};
type Results = {products:Product[]; total:number; page:number; pageSize:number; categories:string[]; sizes:string[]; colors:string[];materials:string[];facets:Record<"categories"|"sizes"|"colors"|"materials"|"prints",Record<string,number>>;tree:{code:string;parent_code:string|null;name_vi:string;count:number}[];industries:{code:string;name_vi:string;count:number}[];ignored_terms:string[]};
const printNames:Record<string,string>={dtg:"DTG",screen_print:"Screen print",vinyl:"Heat-transfer vinyl",sublimation:"Sublimation",embroidery:"Embroidery"};
const audienceNames:Record<string,string>={unisex:"Unisex",male:"Men",female:"Women"};

const sceneKey="weavelink-showroom-scene";
const money=(n:number)=>`${new Intl.NumberFormat("vi-VN").format(n)} ₫`;
// The clicked garment travels to the product page's stage where the browser supports cross-page view transitions.
// Only one element may hold the name, and Back can restore a page where an earlier click set it.
function carry(e:React.MouseEvent<HTMLElement>){document.querySelectorAll<HTMLElement>("[data-garment]").forEach(x=>x.style.removeProperty("view-transition-name"));const g=e.currentTarget.querySelector<HTMLElement>("[data-garment]");if(g)g.style.setProperty("view-transition-name","garment");}

export function CatalogGrid() {
  const [data,setData]=useState<Results|null>(null);
  const [message,setMessage]=useState("");
  const [category,setCategory]=useState("");
  const [sort,setSort]=useState("name");
  const [sortChosen,setSortChosen]=useState(false);
  const [query,setQuery]=useState("");
  const [search,setSearch]=useState("");
  const [size,setSize]=useState("");
  const [color,setColor]=useState("");
  const [filtersOpen,setFiltersOpen]=useState(false);
  const [scene,setScene]=useState<Scene>("White"),[stock,setStock]=useState<Product[]>([]);
  // The rack keeps every garment at hand, so switching category never shows an empty rail while the results load.
  // shortcut: one page of the API (20 styles); page through it when the catalogue grows past that.
  useEffect(()=>{fetch("/api/catalog?view=styles").then(r=>r.ok?r.json():null).then(r=>{if(r)setStock(r.products);}).catch(()=>{/* The rack then hangs the loaded results instead. */});},[]);
  useEffect(()=>{setScene(toScene(sessionStorage.getItem(sceneKey))??"White");},[]);
  const chooseScene=(s:Scene)=>{setScene(s);sessionStorage.setItem(sceneKey,s);};
  const [material,setMaterial]=useState(""),[minPrice,setMinPrice]=useState(""),[maxPrice,setMaxPrice]=useState("");
  const [cat,setCat]=useState(""),[sub,setSub]=useState(""),[industry,setIndustry]=useState(""),[audience,setAudience]=useState(""),[print,setPrint]=useState("");
  useEffect(()=>{
    const controller=new AbortController();
    const params=new URLSearchParams(window.location.search);
    setQuery(params.toString()); setCategory(params.get("category")??params.get("scope")??""); setSort(params.get("sort")??"name");setSortChosen(params.has("sort"));
    setSearch(params.get("q")??""); setSize(params.get("size")??""); setColor(params.get("color")??"");setMaterial(params.get("material")??"");setMinPrice(params.get("min_price")??"");setMaxPrice(params.get("max_price")??"");setCat(params.get("cat")??"");setSub(params.get("sub")??"");setIndustry(params.get("industry")??"");setAudience(params.get("audience")??"");setPrint(params.get("print")??"");setSort(params.get("sort")??(params.get("q")?"relevance":"name"));
    load(params);
    return ()=>controller.abort();
  },[]);
  const pending=useRef<AbortController|null>(null);
  // Results reload in place (no page navigation), so typing and filtering keep focus and scroll.
  function load(params:URLSearchParams){
    pending.current?.abort();const c=new AbortController();pending.current=c;setMessage("");
    const request=new URLSearchParams(params);request.set("view","styles");
    fetch(`/api/catalog?${request}`,{signal:c.signal})
      .then(async response=>{ const result=await response.json(); if(!response.ok) throw new Error(result.error?.message??"Catalog unavailable."); setData(result); })
      .catch(error=>{if(error.name!=="AbortError")setMessage(error.message);});
  }
  // S14: typing only shows Product Finder suggestions; Enter, "View all results", a keyword chip or clear runs the grid search.
  function runSearch(value:string){const q=value.trim();setSearch(q);go({q,sort:sortChosen?sort:q?"relevance":"name"});}
  // S14 (2026-11-23): every filter applies as soon as it changes; a price applies when the field is left or Enter is pressed.
  function go(over:Record<string,string>={}) {
    const values:Record<string,string>={category,cat,sub,industry,audience,print,sort,q:new URLSearchParams(query).get("q")??"",size,color,material,min_price:minPrice,max_price:maxPrice,...over};
    const params=new URLSearchParams(); for(const [key,value] of Object.entries(values)) if(value)params.set(key,value);
    window.history.replaceState(null,"",`/catalog${params.size?`?${params}`:""}${window.location.hash}`);
    setQuery(params.toString());load(params);
  }
  const chipLabels:Record<string,string>={cat:"Category",sub:"Type",industry:"Industry",audience:"Gender",print:"Print",category:"Line",q:"Search",size:"Size",color:"Colour",material:"Material",min_price:"From",max_price:"To"};
  const active=[...new URLSearchParams(query).entries()].filter(([k,v])=>chipLabels[k]&&v);
  function withCategory(value:string){const p=new URLSearchParams(query);p.delete("page");p.delete("scope");if(value)p.set("category",value);else p.delete("category");return `/catalog${p.size?`?${p}`:""}`;}
  function withTree(key:"cat"|"sub"|"",value:string){const p=new URLSearchParams(query);for(const k of ["page","scope","category","cat","sub"])p.delete(k);if(key)p.set(key,value);return `/catalog${p.size?`?${p}`:""}`;}
  const label=(k:string,v:string)=>k==="cat"||k==="sub"?data?.tree.find(c=>c.code===v)?.name_vi??v:k==="industry"?data?.industries.find(i=>i.code===v)?.name_vi??v:k==="print"?printNames[v]??v:k==="audience"?audienceNames[v]??v:v;
  const heading=data?.tree.find(c=>c.code===(sub||cat))?.name_vi??(category||"All");
  const priceKey=(e:React.KeyboardEvent<HTMLInputElement>)=>{if(e.key==="Enter"){e.preventDefault();go();}};
  const priceBlur=(key:string,value:string)=>{if(value!==(new URLSearchParams(query).get(key)??""))go();};
  function without(key:string){const p=new URLSearchParams(query);p.delete(key);p.delete("page");return `/catalog${p.size?`?${p}`:""}`;}
  function apply(event:FormEvent<HTMLFormElement>) { event.preventDefault(); runSearch(search); }
  function pageHref(page:number) { const params=new URLSearchParams(query); params.set("page",String(page)); return `/catalog?${params}${window.location.hash}`; }
  const href=(p:Product)=>{const q=new URLSearchParams(query);q.set("tone",scene);return `/products/${p.product_id}?${q}`;};
  // A garment not made in the showroom colour keeps its own first colour.
  const shade=(p:Product)=>p.colors.includes(scene)?scene:p.colors[0]??"",garment=(p:Product)=>cutout(p.subcategory_code,shade(p));
  const photo=(p:Product)=>p.catalog_image_url??(p.image_id?`/api/catalog/images/${p.image_id}`:null);
  const tops=data?.tree.filter(c=>!c.parent_code)??[],openTop=tops.find(t=>t.code===cat||data?.tree.some(c=>c.code===sub&&c.parent_code===t.code));
  // Categories change in place, so the rack can slide the new garments in; modified clicks still open the link.
  const pick=(nextCat:string,nextSub:string)=>(e:React.MouseEvent)=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();setCat(nextCat);setSub(nextSub);setCategory("");go({cat:nextCat,sub:nextSub,category:""});};
  const place=(p:Product)=>tops.findIndex(t=>t.code===p.category_code);
  // Search and the panel filters are judged by the server; category alone can be answered from the stock.
  const narrowed=[...new URLSearchParams(query).entries()].some(([k,v])=>v&&!["cat","sub","sort","page"].includes(k));
  const hung=[...(narrowed||!stock.length?data?.products??[]:stock)].filter(p=>garment(p)&&(!cat||p.category_code===cat)&&(!sub||p.subcategory_code===sub)).sort((a,b)=>place(a)-place(b));
  return <div data-scene={scene.toLowerCase()}>
    <style href="page-transition" precedence="high">{"@view-transition{navigation:auto}"}</style>
    <section className="sr-hero" aria-labelledby="catalog-title">
      <div className="sr-wrap sr-hero-top">
        <div><h1 id="catalog-title">Product Catalog</h1><p>Explore base garments to customize for your next order.</p></div>
        <div className="sr-scenes" role="radiogroup" aria-label="Garment colour">{SCENES.map(s=><button key={s} type="button" role="radio" aria-checked={s===scene} data-tone={s.toLowerCase()} onClick={()=>chooseScene(s)}><i aria-hidden="true"/>{s}</button>)}</div>
      </div>
      <nav className="sr-wrap sr-signs" aria-label="Product categories"><a href={withTree("","")} onClick={pick("","")} aria-current={!cat&&!sub&&!category?"page":undefined}>All</a>{tops.map(top=><a key={top.code} href={withTree("cat",top.code)} onClick={pick(top.code,"")} aria-current={openTop?.code===top.code?"page":undefined}><span>{top.name_vi}</span> <small>{top.count}</small></a>)}</nav>
      {/* Decorative: the same products, with full details, are listed in the grid below. */}
      <div className="sr-rack" aria-hidden="true" data-few={hung.length<5||undefined}><div className="sr-rail" key={`${cat}|${sub}|${scene}`}>{hung.map((p,i)=><a key={p.product_id} className={i>0&&hung[i-1].category_code!==p.category_code?"is-next":undefined} href={href(p)} tabIndex={-1} onClick={carry} style={{"--i":i,"--hang":hangOffset(p.subcategory_code,shade(p))} as React.CSSProperties}>
        <span className="sr-hanging"><svg viewBox="0 0 30 60"><path d="M15 60V34c0-5 11-7 11-18A11 11 0 0 0 4 16"/></svg><img data-garment src={garment(p)!} alt="" width="560" height="560"/></span><b>{p.style_name??p.name}</b></a>)}</div></div>
    </section>
    <section className="sr-wrap sr-body" aria-label="Product catalog">
      <div className="sr-bar">
        <form className="catalog-search" role="search" onSubmit={apply}><ProductFinder value={search} applied={new URLSearchParams(query).get("q")??""} onSubmit={runSearch} onChange={setSearch} filters={new URLSearchParams(Object.fromEntries(Object.entries({category}).filter(([,v])=>v))).toString()}/></form>
        <button type="button" className="sr-pill" aria-expanded={filtersOpen} aria-controls="catalog-filters" onClick={()=>setFiltersOpen(v=>!v)}>Filters</button>
        <label className="sr-sort"><span className="visually-hidden">Sort by</span><select value={sort} onChange={event=>{setSort(event.target.value);setSortChosen(true);go({sort:event.target.value});}}>{search.trim()&&<option value="relevance">Best match</option>}<option value="name">Default (A–Z)</option><option value="created_at">Newest</option><option value="unit_price_vnd">Price: low to high</option><option value="price_desc">Price: high to low</option></select></label>
      </div>
      {openTop&&<nav className="sr-subcats" aria-label={openTop.name_vi}>{data!.tree.filter(c=>c.parent_code===openTop.code).map(c=><a key={c.code} href={withTree("sub",c.code)} onClick={pick("",c.code)} aria-current={sub===c.code?"page":undefined}>{c.name_vi}</a>)}</nav>}
      <form id="catalog-filters" className="sr-filters" hidden={!filtersOpen} onSubmit={apply}>
        {data&&data.industries.length>0&&<label>Industry<select value={industry} onChange={e=>{setIndustry(e.target.value);go({industry:e.target.value});}}><option value="">All industries</option>{data.industries.map(i=><option key={i.code} value={i.code}>{i.name_vi} ({i.count})</option>)}</select></label>}
        <label>Gender<select value={audience} onChange={e=>{setAudience(e.target.value);go({audience:e.target.value});}}><option value="">All</option><option value="male">Men</option><option value="female">Women</option><option value="unisex">Unisex</option></select></label>
        {data&&data.materials.length>0&&<label>Material<select value={material} onChange={e=>{setMaterial(e.target.value);go({material:e.target.value});}}><option value="">All materials</option>{data.materials.map(v=><option key={v} value={v}>{v}</option>)}</select></label>}
        <fieldset><legend>Price per garment (₫)</legend><div className="filter-price"><input type="number" min="0" step="1000" inputMode="numeric" aria-label="Minimum price" placeholder="Min" value={minPrice} onChange={e=>setMinPrice(e.target.value)} onBlur={()=>priceBlur("min_price",minPrice)} onKeyDown={priceKey}/><span aria-hidden="true">–</span><input type="number" min="0" step="1000" inputMode="numeric" aria-label="Maximum price" placeholder="Max" value={maxPrice} onChange={e=>setMaxPrice(e.target.value)} onBlur={()=>priceBlur("max_price",maxPrice)} onKeyDown={priceKey}/></div></fieldset>
      </form>
      {message?<p className="catalog-message" role="alert">{message} <a href="/catalog">Clear filters and retry</a></p>:null}
      {!data&&!message?<p className="catalog-message" role="status">Loading products…</p>:null}
      {data&&<>
        <div className="sr-title"><h2>{heading} <span>({data.total})</span></h2><CopilotCompareButton /></div>
        {active.length>0&&<ul className="filter-chips" aria-label="Active filters">{active.map(([k,v])=><li key={k}><a href={without(k)} aria-label={`Remove ${chipLabels[k]} filter ${label(k,v)}`}>{chipLabels[k]}: {label(k,v)} <span aria-hidden="true">×</span></a></li>)}<li><a href="/catalog">Clear filters</a></li></ul>}
        {data.ignored_terms?.length>0&&<p className="catalog-ignored" role="status">Ignored: <strong>{data.ignored_terms.join(", ")}</strong> — no product mentions {data.ignored_terms.length>1?"these words":"this word"}.</p>}
        <p className="visually-hidden" aria-live="polite">Showing <strong>{data.products.length}</strong> of <strong>{data.total}</strong> garment styles</p>
        {data.products.length===0?<p className="catalog-message">No matching products. <a href="/catalog">Clear filters</a></p>:<div className="sr-grid">{data.products.map(product=>{const front=garment(product),from=product.price_from??product.base_unit_price_vnd,materials=product.style_materials??product.materials;return <article className="sr-card" key={product.product_id} onClick={carry}>
          <div className="sr-tile">{front?<img className="sr-garment" data-garment src={front} alt="" width="560" height="560"/>:photo(product)?<img className="sr-photo" src={photo(product)!} alt=""/>:<span>Image unavailable</span>}</div>
          <div className="sr-info"><h3><a href={href(product)}>{product.style_name??product.name}</a></h3>
            <p className="sr-price"><small>From</small> <strong>{money(from)}</strong></p>
            <p className="sr-materials">{materials.map((m,i)=><span key={m}>{i>0&&" · "}<span>{m}</span></span>)}</p>
            <p className="sr-terms"><span>Minimum order</span> <b>{product.min_order_quantity}</b>{product.price_best!==undefined&&product.price_best<from&&<> · <b>{money(product.price_best)}</b> <span>from</span> <b>{product.best_qty}</b></>}</p>
          </div>
        </article>;})}</div>}
        <nav className="pagination" aria-label="Catalog pages">
          {data.page>1&&<a href={pageHref(data.page-1)}>Previous</a>}
          {data.total>data.pageSize&&<span>Page {data.page} of {Math.ceil(data.total/data.pageSize)}</span>}
          {data.page*data.pageSize<data.total&&<a href={pageHref(data.page+1)}>Next</a>}
        </nav>
      </>}
    </section>
  </div>;
}
