"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {ProductFinder} from "./product-finder";
import {Copilot} from "./copilot";

type Product = {style_name?:string;variant_count?:number;price_from?:number;style_materials?:string[];product_id:string; name:string; sku:string; category:string; branch:string; base_unit_price_vnd:number; min_order_quantity:number; sizes:string[]; materials:string[]; image_id:string|null;image_is_demo:boolean;catalog_image_url?:string};
type Results = {products:Product[]; total:number; page:number; pageSize:number; categories:string[]; sizes:string[]; colors:string[];materials:string[];facets:Record<"categories"|"sizes"|"colors"|"materials",Record<string,number>>};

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
  useEffect(()=>{
    const controller=new AbortController();
    const params=new URLSearchParams(window.location.search);
    setQuery(params.toString()); setCategory(params.get("category")??params.get("scope")??""); setSort(params.get("sort")??"name");setSortChosen(params.has("sort"));
    setSearch(params.get("q")??""); setSize(params.get("size")??""); setColor(params.get("color")??"");setMaterial(params.get("material")??"");setMinPrice(params.get("min_price")??"");setMaxPrice(params.get("max_price")??"");setSort(params.get("sort")??(params.get("q")?"relevance":"name"));
    const request=new URLSearchParams(params);request.set("view","styles");
    fetch(`/api/catalog?${request}`,{signal:controller.signal})
      .then(async response=>{ const result=await response.json(); if(!response.ok) {const e=result.error;throw new Error(e?`${e.code}: ${e.message} [${e.request_id}]`:"Catalog unavailable.");} setData(result); })
      .catch(error=>{if(error.name!=="AbortError")setMessage(error.message);});
    return ()=>controller.abort();
  },[]);
  // Dropdowns apply immediately; the button remains for the search box and price range.
  function go(over:Record<string,string>={}) {
    const values:Record<string,string>={category,sort,q:search.trim(),size,color,material,min_price:minPrice,max_price:maxPrice,...over};
    const params=new URLSearchParams(); for(const [key,value] of Object.entries(values)) if(value)params.set(key,value);
    window.location.assign(`/catalog${params.size?`?${params}`:""}${window.location.hash}`);
  }
  const chipLabels:Record<string,string>={category:"Category",q:"Search",size:"Size",color:"Colour",material:"Material",min_price:"From",max_price:"To"};
  const active=[...new URLSearchParams(query).entries()].filter(([k,v])=>chipLabels[k]&&v);
  function withCategory(value:string){const p=new URLSearchParams(query);p.delete("page");p.delete("scope");if(value)p.set("category",value);else p.delete("category");return `/catalog${p.size?`?${p}`:""}`;}
  function without(key:string){const p=new URLSearchParams(query);p.delete(key);p.delete("page");return `/catalog${p.size?`?${p}`:""}`;}
  function apply(event:FormEvent<HTMLFormElement>) { event.preventDefault(); go(); }
  function pageHref(page:number) { const params=new URLSearchParams(query); params.set("page",String(page)); return `/catalog?${params}${window.location.hash}`; }
  return <section className={`catalog-layout${filtersHidden?" is-filters-hidden":""}`} aria-label="Product catalog">
    <form className="catalog-search" role="search" onSubmit={apply}><ProductFinder value={search} onChange={value=>{setSearch(value);if(!sortChosen)setSort(value.trim()?"relevance":"name");}} filters={new URLSearchParams(Object.fromEntries(Object.entries({category}).filter(([,v])=>v))).toString()}/><button type="submit">Search</button></form>
    <div className="catalog-toolbar"><p className="catalog-toolbar-title">{category||"Uniforms"}{data&&<span> ({data.total})</span>}</p><button type="button" className="catalog-hide-filters" aria-pressed={filtersHidden} onClick={()=>setFiltersHidden(v=>!v)}>{filtersHidden?"Show filters":"Hide filters"}</button></div>
    <form className={`catalog-filters${filtersOpen?" is-open":""}`} onSubmit={apply}>
      <div className="filter-heading"><strong>Filters{active.length>0&&<span className="filter-count">{active.length}</span>}</strong><button type="button" className="filters-toggle" aria-expanded={filtersOpen} onClick={()=>setFiltersOpen(v=>!v)}>{filtersOpen?"Hide":"Show"}</button><a href="/catalog">Clear all</a></div>
      <nav className="catalog-cats" aria-label="Product categories"><p>Uniforms</p><a href={withCategory("")} aria-current={!category?"page":undefined}>All uniforms</a>{data?.categories.map(value=><a key={value} href={withCategory(value)} aria-current={category===value?"page":undefined}>{value}</a>)}</nav>

      <label>Category<select value={category} onChange={event=>{setCategory(event.target.value);}}>
        <option value="">All categories</option>{!data && category && <option value={category}>{category}</option>}{data?.categories.map(value=><option key={value} value={value}>{value} ({data.facets.categories[value]??0})</option>)}
      </select></label>
      <label>Sort by<select value={sort} onChange={event=>{setSort(event.target.value);setSortChosen(true);}}>
        <option value="relevance">Relevance</option>
        <option value="name">Name</option><option value="unit_price_vnd">Price</option><option value="created_at">Date added</option>
      </select></label>{data&&data.sizes.length>0&&<fieldset className="filter-group"><legend>Size</legend><div className="filter-chipset">{data.sizes.map(v=><button type="button" key={v} aria-pressed={size===v} onClick={()=>setSize(size===v?"":v)}>{v}</button>)}</div></fieldset>}
      {data&&data.colors.length>0&&<fieldset className="filter-group"><legend>Colour</legend><div className="filter-chipset">{data.colors.map(v=><button type="button" key={v} aria-pressed={color===v} onClick={()=>setColor(color===v?"":v)}>{v}</button>)}</div></fieldset>}
      {data&&data.materials.length>0&&<label>Material<select value={material} onChange={e=>setMaterial(e.target.value)}><option value="">All materials</option>{data.materials.map(v=><option key={v} value={v}>{v}</option>)}</select></label>}
      <fieldset className="filter-group"><legend>Price per garment (₫)</legend><div className="filter-price"><input type="number" min="0" step="1000" inputMode="numeric" aria-label="Minimum price" placeholder="Min" value={minPrice} onChange={e=>setMinPrice(e.target.value)}/><span aria-hidden="true">–</span><input type="number" min="0" step="1000" inputMode="numeric" aria-label="Maximum price" placeholder="Max" value={maxPrice} onChange={e=>setMaxPrice(e.target.value)}/></div></fieldset>
      <button type="submit">Apply filters</button>
    </form>
    <div className="catalog-results">
      {message?<p className="catalog-message" role="alert">{message} <a href="/catalog">Clear filters and retry</a></p>:null}
      {!data&&!message?<p className="catalog-message" role="status">Loading products…</p>:null}
      {data&&<>{active.length>0&&<ul className="filter-chips" aria-label="Active filters">{active.map(([k,v])=><li key={k}><a href={without(k)} aria-label={`Remove ${chipLabels[k]} filter ${v}`}>{chipLabels[k]}: {v} <span aria-hidden="true">×</span></a></li>)}</ul>}<p className="results-count" aria-live="polite">Showing <strong>{data.products.length}</strong> of <strong>{data.total}</strong> garment styles</p>
        <Copilot products={data.products}>{({selecting,selected,toggle,disabled})=>data.products.length===0?<p className="catalog-message">No matching products. <a href="/catalog">Clear filters</a></p>:<div className={`product-grid${selecting?" is-selecting":""}`}>{data.products.map(product=><article className={`product-card${selected.includes(product.product_id)?" is-selected":""}${disabled(product)&&!selected.includes(product.product_id)?" is-locked":""}`} key={product.product_id} onClickCapture={selecting?e=>{
              // Compare mode: a click anywhere on the card ticks it instead of opening the product page.
              if((e.target as HTMLElement).closest(".compare-check"))return;
              e.preventDefault();e.stopPropagation();toggle(product);
            }:undefined}>
            {selecting&&<label className="compare-check"><input type="checkbox" checked={selected.includes(product.product_id)} disabled={disabled(product)} onChange={()=>toggle(product)}/>Compare {product.name}</label>}
            <a className="product-image" href={`/products/${product.product_id}${query?`?${query}`:""}`}>
              {product.catalog_image_url?<img src={product.catalog_image_url} alt={product.name} />:product.image_id?<img src={`/api/catalog/images/${product.image_id}`} alt={`${product.image_is_demo?"Demo illustration of ":""}${product.name}`} />:<div className="image-placeholder">Image unavailable</div>}
              {product.image_is_demo&&!product.catalog_image_url&&<span className="demo-label">Demo illustration</span>}
            </a>
            <div className="product-content"><div className="product-meta"><span className="product-sku">{product.sku}</span><span>{product.category}</span></div>
              <h2><a href={`/products/${product.product_id}${query?`?${query}`:""}`}>{product.style_name??product.name}</a></h2>
              <dl className="product-facts"><div><dt>Materials</dt><dd>{(product.style_materials??product.materials).join(" · ")||"—"}</dd></div><div><dt>Sizes</dt><dd>{product.sizes.join(" · ")||"—"}</dd></div><div><dt>Base price from</dt><dd>{new Intl.NumberFormat("vi-VN").format(product.price_from??product.base_unit_price_vnd)} ₫</dd></div><div><dt>Minimum order</dt><dd>{product.min_order_quantity} garments</dd></div></dl>
              <a className="product-action" href={`/products/${product.product_id}${query?`?${query}`:""}`}>View product <span aria-hidden="true">→</span></a>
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
