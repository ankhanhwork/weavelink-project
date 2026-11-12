"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {ProductFinder} from "./product-finder";
import {Copilot} from "./copilot";

type Product = {product_id:string; name:string; sku:string; category:string; branch:string; base_unit_price_vnd:number; min_order_quantity:number; sizes:string[]; materials:string[]; image_id:string|null;image_is_demo:boolean;catalog_image_url?:string};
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
  const [material,setMaterial]=useState(""),[minPrice,setMinPrice]=useState(""),[maxPrice,setMaxPrice]=useState("");
  useEffect(()=>{
    const controller=new AbortController();
    const params=new URLSearchParams(window.location.search);
    setQuery(params.toString()); setCategory(params.get("category")??params.get("scope")??""); setSort(params.get("sort")??"name");setSortChosen(params.has("sort"));
    setSearch(params.get("q")??""); setSize(params.get("size")??""); setColor(params.get("color")??"");setMaterial(params.get("material")??"");setMinPrice(params.get("min_price")??"");setMaxPrice(params.get("max_price")??"");setSort(params.get("sort")??(params.get("q")?"relevance":"name"));
    fetch(`/api/catalog${params.size?`?${params}`:""}`,{signal:controller.signal})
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
  function apply(event:FormEvent<HTMLFormElement>) { event.preventDefault(); go(); }
  function pageHref(page:number) { const params=new URLSearchParams(query); params.set("page",String(page)); return `/catalog?${params}${window.location.hash}`; }
  return <section className="catalog-layout" aria-label="Product catalog">
    <form className="catalog-filters" onSubmit={apply}>
      <div className="filter-heading"><strong>Filters</strong><a href="/catalog">Clear all</a></div>
      <ProductFinder value={search} onChange={value=>{setSearch(value);if(!sortChosen)setSort(value.trim()?"relevance":"name");}} filters={new URLSearchParams(Object.fromEntries(Object.entries({category,size,color,material,min_price:minPrice,max_price:maxPrice}).filter(([,v])=>v))).toString()}/>
      <label>Category<select value={category} onChange={event=>{setCategory(event.target.value);go({category:event.target.value});}}>
        <option value="">All categories</option>{!data && category && <option value={category}>{category}</option>}{data?.categories.map(value=><option key={value} value={value}>{value} ({data.facets.categories[value]??0})</option>)}
      </select></label>
      <label>Size<select value={size} onChange={event=>{setSize(event.target.value);go({size:event.target.value});}}>
        <option value="">All sizes</option>{!data && size && <option value={size}>{size}</option>}{data?.sizes.map(value=><option key={value} value={value}>{value} ({data.facets.sizes[value]??0})</option>)}
      </select></label>
      <label>Color<select value={color} onChange={event=>{setColor(event.target.value);go({color:event.target.value});}}>
        <option value="">All colors</option>{!data && color && <option value={color}>{color}</option>}{data?.colors.map(value=><option key={value} value={value}>{value} ({data.facets.colors[value]??0})</option>)}
      </select></label>
      <label>Material<select value={material} onChange={e=>{setMaterial(e.target.value);go({material:e.target.value});}}><option value="">All materials</option>{data?.materials.map(m=><option key={m} value={m}>{m} ({data.facets.materials[m]??0})</option>)}</select></label>
      <label>Minimum price (VND)<input type="number" min={0} step={1} value={minPrice} onChange={e=>setMinPrice(e.target.value)}/></label><label>Maximum price (VND)<input type="number" min={0} step={1} value={maxPrice} onChange={e=>setMaxPrice(e.target.value)}/></label>
      <label>Sort by<select value={sort} onChange={event=>{setSort(event.target.value);setSortChosen(true);go({sort:event.target.value});}}>
        <option value="relevance">Relevance</option>
        <option value="name">Name</option><option value="unit_price_vnd">Price</option><option value="created_at">Date added</option>
      </select></label><button type="submit">Apply filters</button>
    </form>
    <div className="catalog-results">
      {message?<p className="catalog-message" role="alert">{message} <a href="/catalog">Clear filters and retry</a></p>:null}
      {!data&&!message?<p className="catalog-message" role="status">Loading products…</p>:null}
      {data&&<><p className="results-count" aria-live="polite">Showing <strong>{data.products.length}</strong> of <strong>{data.total}</strong> products</p>
        <Copilot products={data.products}>{({selecting,selected,toggle,disabled})=>data.products.length===0?<p className="catalog-message">No matching products. <a href="/catalog">Clear filters</a></p>:<div className="product-grid">{data.products.map(product=><article className="product-card" key={product.product_id}>
            {selecting&&<label className="compare-check"><input type="checkbox" checked={selected.includes(product.product_id)} disabled={disabled(product)} onChange={()=>toggle(product)}/>Compare {product.name}</label>}
            <a className="product-image" href={`/products/${product.product_id}${query?`?${query}`:""}`}>
              {product.catalog_image_url?<img src={product.catalog_image_url} alt={product.name} />:product.image_id?<img src={`/api/catalog/images/${product.image_id}`} alt={`${product.image_is_demo?"Demo illustration of ":""}${product.name}`} />:<div className="image-placeholder">Image unavailable</div>}
              {product.image_is_demo&&!product.catalog_image_url&&<span className="demo-label">Demo illustration</span>}
            </a>
            <div className="product-content"><div className="product-meta"><span className="product-sku">{product.sku}</span><span>{product.category}</span></div>
              <h2><a href={`/products/${product.product_id}${query?`?${query}`:""}`}>{product.name}</a></h2>
              <dl className="product-facts"><div><dt>Material</dt><dd>{product.materials.join(" · ")||"—"}</dd></div><div><dt>Sizes</dt><dd>{product.sizes.join(" · ")||"—"}</dd></div><div><dt>Base price</dt><dd>{new Intl.NumberFormat("vi-VN").format(product.base_unit_price_vnd)} ₫</dd></div><div><dt>Minimum order</dt><dd>{product.min_order_quantity} garments</dd></div></dl>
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
