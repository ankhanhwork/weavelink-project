"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import {ProductFinder} from "./product-finder";
import {Copilot} from "./copilot";

type Product = {subcategory?:string|null;style_name?:string;variant_count?:number;price_from?:number;style_materials?:string[];product_id:string; name:string; sku:string; category:string; branch:string; base_unit_price_vnd:number; min_order_quantity:number; sizes:string[]; materials:string[]; image_id:string|null;image_is_demo:boolean;catalog_image_url?:string};
type Results = {products:Product[]; total:number; page:number; pageSize:number; categories:string[]; sizes:string[]; colors:string[];materials:string[];facets:Record<"categories"|"sizes"|"colors"|"materials"|"prints",Record<string,number>>;tree:{code:string;parent_code:string|null;name_vi:string;count:number}[];industries:{code:string;name_vi:string;count:number}[];ignored_terms:string[]};
const printNames:Record<string,string>={dtg:"DTG",screen_print:"Screen print",vinyl:"Heat-transfer vinyl",sublimation:"Sublimation",embroidery:"Embroidery"};
const audienceNames:Record<string,string>={unisex:"Unisex",male:"Men",female:"Women"};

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
  const [filtersOpen,setFiltersOpen]=useState(false),[filtersHidden,setFiltersHidden]=useState(false);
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
  // Search runs as the shopper types (debounced); there is no Search button.
  const first=useRef(true);
  useEffect(()=>{if(first.current){first.current=false;return;}const t=setTimeout(()=>{if(search.trim()!==(new URLSearchParams(query).get("q")??""))go({q:search.trim(),sort:sortChosen?sort:search.trim()?"relevance":"name"});},450);return()=>clearTimeout(t);},[search]);
  // S14 (2026-11-23): every filter applies as soon as it changes; a price applies when the field is left or Enter is pressed.
  function go(over:Record<string,string>={}) {
    const values:Record<string,string>={category,cat,sub,industry,audience,print,sort,q:search.trim(),size,color,material,min_price:minPrice,max_price:maxPrice,...over};
    const params=new URLSearchParams(); for(const [key,value] of Object.entries(values)) if(value)params.set(key,value);
    window.history.replaceState(null,"",`/catalog${params.size?`?${params}`:""}${window.location.hash}`);
    setQuery(params.toString());load(params);
  }
  const chipLabels:Record<string,string>={cat:"Category",sub:"Type",industry:"Industry",audience:"Audience",print:"Print",category:"Line",q:"Search",size:"Size",color:"Colour",material:"Material",min_price:"From",max_price:"To"};
  const active=[...new URLSearchParams(query).entries()].filter(([k,v])=>chipLabels[k]&&v);
  function withCategory(value:string){const p=new URLSearchParams(query);p.delete("page");p.delete("scope");if(value)p.set("category",value);else p.delete("category");return `/catalog${p.size?`?${p}`:""}`;}
  function withTree(key:"cat"|"sub"|"",value:string){const p=new URLSearchParams(query);for(const k of ["page","scope","category","cat","sub"])p.delete(k);if(key)p.set(key,value);return `/catalog${p.size?`?${p}`:""}`;}
  const label=(k:string,v:string)=>k==="cat"||k==="sub"?data?.tree.find(c=>c.code===v)?.name_vi??v:k==="industry"?data?.industries.find(i=>i.code===v)?.name_vi??v:k==="print"?printNames[v]??v:k==="audience"?audienceNames[v]??v:v;
  const heading=data?.tree.find(c=>c.code===(sub||cat))?.name_vi??(category||"All uniforms");
  const priceKey=(e:React.KeyboardEvent<HTMLInputElement>)=>{if(e.key==="Enter"){e.preventDefault();go();}};
  const priceBlur=(key:string,value:string)=>{if(value!==(new URLSearchParams(query).get(key)??""))go();};
  function without(key:string){const p=new URLSearchParams(query);p.delete(key);p.delete("page");return `/catalog${p.size?`?${p}`:""}`;}
  function apply(event:FormEvent<HTMLFormElement>) { event.preventDefault(); go(); }
  function pageHref(page:number) { const params=new URLSearchParams(query); params.set("page",String(page)); return `/catalog?${params}${window.location.hash}`; }
  return <section className={`catalog-layout${filtersHidden?" is-filters-hidden":""}`} aria-label="Product catalog">
    <form className="catalog-search" role="search" onSubmit={apply}><ProductFinder value={search} onChange={value=>{setSearch(value);if(!sortChosen)setSort(value.trim()?"relevance":"name");}} filters={new URLSearchParams(Object.fromEntries(Object.entries({category}).filter(([,v])=>v))).toString()}/></form>
    <div className="catalog-toolbar"><p className="catalog-toolbar-title">{heading}{data&&<span> ({data.total})</span>}</p><button type="button" className="catalog-hide-filters" aria-pressed={filtersHidden} onClick={()=>setFiltersHidden(v=>!v)}>{filtersHidden?"Show filters":"Hide filters"}</button></div>
    <form className={`catalog-filters${filtersOpen?" is-open":""}`} onSubmit={apply}>
      <div className="filter-heading"><strong>Filters{active.length>0&&<span className="filter-count">{active.length}</span>}</strong><button type="button" className="filters-toggle" aria-expanded={filtersOpen} onClick={()=>setFiltersOpen(v=>!v)}>{filtersOpen?"Hide":"Show"}</button><a href="/catalog">Clear filters</a></div>
      <nav className="catalog-cats catalog-tree" aria-label="Product categories"><p>Categories</p><a href={withTree("","")} aria-current={!cat&&!sub&&!category?"page":undefined}>All uniforms</a>{data?.tree.filter(c=>!c.parent_code).map(top=><div key={top.code}><a href={withTree("cat",top.code)} aria-current={cat===top.code&&!sub?"page":undefined}>{top.name_vi} <span>{top.count}</span></a>{(cat===top.code||data.tree.some(c=>c.code===sub&&c.parent_code===top.code))&&<ul>{data.tree.filter(c=>c.parent_code===top.code).map(c=><li key={c.code}><a href={withTree("sub",c.code)} aria-current={sub===c.code?"page":undefined}>{c.name_vi} <span>{c.count}</span></a></li>)}</ul>}</div>)}</nav>
      {data&&data.industries.length>0&&<label>Industry<select value={industry} onChange={e=>{setIndustry(e.target.value);go({industry:e.target.value});}}><option value="">All industries</option>{data.industries.map(i=><option key={i.code} value={i.code}>{i.name_vi} ({i.count})</option>)}</select></label>}
      <label>Audience<select value={audience} onChange={e=>{setAudience(e.target.value);go({audience:e.target.value});}}><option value="">Everyone</option><option value="male">Men</option><option value="female">Women</option><option value="unisex">Unisex only</option></select></label>
      {data&&Object.keys(data.facets.prints??{}).length>0&&<label>Print method<select value={print} onChange={e=>{setPrint(e.target.value);go({print:e.target.value});}}><option value="">Any method</option>{Object.keys(data.facets.prints).map(c=><option key={c} value={c}>{printNames[c]??c} ({data.facets.prints[c]})</option>)}</select></label>}
      <label>Sort by<select value={sort} onChange={event=>{setSort(event.target.value);setSortChosen(true);go({sort:event.target.value});}}>
        <option value="relevance">Relevance</option>
        <option value="name">Name</option><option value="unit_price_vnd">Price</option><option value="created_at">Date added</option>
      </select></label>{data&&data.sizes.length>0&&<fieldset className="filter-group"><legend>Size</legend><div className="filter-chipset">{data.sizes.map(v=><button type="button" key={v} aria-pressed={size===v} onClick={()=>{setSize(size===v?"":v);go({size:size===v?"":v});}}>{v}</button>)}</div></fieldset>}
      {data&&data.colors.length>0&&<fieldset className="filter-group"><legend>Colour</legend><div className="filter-chipset">{data.colors.map(v=><button type="button" key={v} aria-pressed={color===v} onClick={()=>{setColor(color===v?"":v);go({color:color===v?"":v});}}>{v}</button>)}</div></fieldset>}
      {data&&data.materials.length>0&&<label>Material<select value={material} onChange={e=>{setMaterial(e.target.value);go({material:e.target.value});}}><option value="">All materials</option>{data.materials.map(v=><option key={v} value={v}>{v}</option>)}</select></label>}
      <fieldset className="filter-group"><legend>Price per garment (₫)</legend><div className="filter-price"><input type="number" min="0" step="1000" inputMode="numeric" aria-label="Minimum price" placeholder="Min" value={minPrice} onChange={e=>setMinPrice(e.target.value)} onBlur={()=>priceBlur("min_price",minPrice)} onKeyDown={priceKey}/><span aria-hidden="true">–</span><input type="number" min="0" step="1000" inputMode="numeric" aria-label="Maximum price" placeholder="Max" value={maxPrice} onChange={e=>setMaxPrice(e.target.value)} onBlur={()=>priceBlur("max_price",maxPrice)} onKeyDown={priceKey}/></div></fieldset>
    </form>
    <div className="catalog-results">
      {message?<p className="catalog-message" role="alert">{message} <a href="/catalog">Clear filters and retry</a></p>:null}
      {!data&&!message?<p className="catalog-message" role="status">Loading products…</p>:null}
      {data&&<>{active.length>0&&<ul className="filter-chips" aria-label="Active filters">{active.map(([k,v])=><li key={k}><a href={without(k)} aria-label={`Remove ${chipLabels[k]} filter ${label(k,v)}`}>{chipLabels[k]}: {label(k,v)} <span aria-hidden="true">×</span></a></li>)}</ul>}{data.ignored_terms?.length>0&&<p className="catalog-ignored" role="status">Ignored: <strong>{data.ignored_terms.join(", ")}</strong> — no product mentions {data.ignored_terms.length>1?"these words":"this word"}.</p>}<p className="results-count" aria-live="polite">Showing <strong>{data.products.length}</strong> of <strong>{data.total}</strong> garment styles</p>
        <Copilot products={data.products}>{({selecting,selected,toggle,disabled,reason})=>data.products.length===0?<p className="catalog-message">No matching products. <a href="/catalog">Clear filters</a></p>:<div className="product-grid">{data.products.map(product=><article className="product-card" key={product.product_id}>
            {/* MFG-04 5.6.5: a group with a single product offers nothing to compare. */}{selecting&&data.products.filter(x=>x.branch===product.branch).length>1&&<label className="compare-check" title={reason(product)||undefined}><input type="checkbox" checked={selected.includes(product.product_id)} disabled={disabled(product)} onChange={()=>toggle(product)}/><span className="visually-hidden">Compare {product.style_name??product.name}</span>{reason(product)&&<small className="compare-reason">{reason(product)}</small>}</label>}
            <a className="product-image" href={`/products/${product.product_id}${query?`?${query}`:""}`}>
              {product.catalog_image_url?<img src={product.catalog_image_url} alt={product.name} />:product.image_id?<img src={`/api/catalog/images/${product.image_id}`} alt={`${product.image_is_demo?"Demo illustration of ":""}${product.name}`} />:<div className="image-placeholder">Image unavailable</div>}
              {product.image_is_demo&&!product.catalog_image_url&&<span className="demo-label">Demo illustration</span>}
            </a>
            <div className="product-content"><div className="product-meta"><span className="product-sku">{product.sku}</span><span>{product.subcategory??product.category}</span></div>
              <h2><a href={`/products/${product.product_id}${query?`?${query}`:""}`}>{product.style_name??product.name}</a></h2>
              <dl className="product-facts"><div><dt>Materials</dt><dd>{(product.style_materials??product.materials).join(" · ")||"—"}</dd></div><div><dt>Sizes</dt><dd>{product.sizes.join(" · ")||"—"}</dd></div><div><dt>From</dt><dd>{new Intl.NumberFormat("vi-VN").format(product.price_from??product.base_unit_price_vnd)} ₫</dd></div><div><dt>Minimum order</dt><dd>{product.min_order_quantity} garments</dd></div></dl>
            </div>
          </article>)}</div>}</Copilot>
        <nav className="pagination" aria-label="Catalog pages">
          {data.page>1&&<a href={pageHref(data.page-1)}>Previous</a>}
          <span>Page {data.page} of {Math.max(1,Math.ceil(data.total/data.pageSize))}</span>
          {data.page*data.pageSize<data.total&&<a href={pageHref(data.page+1)}>Next</a>}
        </nav></>}
    </div>
  </section>;
}
