"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";

type Product = {product_id:string; name:string; sku:string; category:string; base_unit_price_vnd:number; min_order_quantity:number; image_id:string|null};
type Results = {products:Product[]; total:number; page:number; pageSize:number; categories:string[]; sizes:string[]; colors:string[]};

export function CatalogGrid() {
  const [data,setData]=useState<Results|null>(null);
  const [message,setMessage]=useState("");
  const [category,setCategory]=useState("");
  const [sort,setSort]=useState("name");
  const [query,setQuery]=useState("");
  const [search,setSearch]=useState("");
  const [size,setSize]=useState("");
  const [color,setColor]=useState("");
  useEffect(()=>{
    const controller=new AbortController();
    const params=new URLSearchParams(window.location.search);
    setQuery(params.toString()); setCategory(params.get("category")??""); setSort(params.get("sort")??"name");
    setSearch(params.get("q")??""); setSize(params.get("size")??""); setColor(params.get("color")??"");
    fetch(`/api/catalog${params.size?`?${params}`:""}`,{signal:controller.signal})
      .then(async response=>{ const result=await response.json(); if(!response.ok) throw new Error(result.error?.message??"Catalog unavailable."); setData(result); })
      .catch(error=>{if(error.name!=="AbortError")setMessage(error.message);});
    return ()=>controller.abort();
  },[]);
  function apply(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params=new URLSearchParams(); if(category)params.set("category",category); if(sort!=="name")params.set("sort",sort); if(search.trim())params.set("q",search.trim()); if(size)params.set("size",size); if(color)params.set("color",color);
    window.location.assign(`/catalog${params.size?`?${params}`:""}`);
  }
  function pageHref(page:number) { const params=new URLSearchParams(query); params.set("page",String(page)); return `/catalog?${params}`; }
  return <section className="catalog-layout" aria-label="Product catalog">
    <form className="catalog-filters" onSubmit={apply}>
      <div className="filter-heading"><strong>Filters</strong><a href="/catalog">Clear all</a></div>
      <label>Search<input type="search" value={search} onChange={event=>setSearch(event.target.value)} maxLength={100} placeholder="Product name or SKU" /></label>
      <label>Category<select value={category} onChange={event=>setCategory(event.target.value)}>
        <option value="">All categories</option>{!data && category && <option value={category}>{category}</option>}{data?.categories.map(value=><option key={value}>{value}</option>)}
      </select></label>
      <label>Size<select value={size} onChange={event=>setSize(event.target.value)}>
        <option value="">All sizes</option>{!data && size && <option value={size}>{size}</option>}{data?.sizes.map(value=><option key={value}>{value}</option>)}
      </select></label>
      <label>Color<select value={color} onChange={event=>setColor(event.target.value)}>
        <option value="">All colors</option>{!data && color && <option value={color}>{color}</option>}{data?.colors.map(value=><option key={value}>{value}</option>)}
      </select></label>
      <label>Sort by<select value={sort} onChange={event=>setSort(event.target.value)}>
        <option value="name">Name</option><option value="unit_price_vnd">Price</option><option value="created_at">Date added</option>
      </select></label><button type="submit">Apply filters</button>
    </form>
    <div className="catalog-results">
      {message?<p className="catalog-message" role="alert">{message} <a href="/catalog">Clear filters and retry</a></p>:null}
      {!data&&!message?<p className="catalog-message" role="status">Loading products…</p>:null}
      {data&&<><p className="results-count" aria-live="polite">Showing <strong>{data.products.length}</strong> of <strong>{data.total}</strong> products</p>
        {data.products.length===0?<p className="catalog-message">No matching products. <a href="/catalog">Clear filters</a></p>:
          <div className="product-grid">{data.products.map(product=><article className="product-card" key={product.product_id}>
            <a className="product-image" href={`/products/${product.product_id}${query?`?${query}`:""}`}>
              {product.image_id?<img src={`/api/catalog/images/${product.image_id}`} alt={`Demo illustration of ${product.name}`} />:<div className="image-placeholder">Image unavailable</div>}
              <span className="demo-label">Demo illustration</span>
            </a>
            <div className="product-content"><div className="product-meta"><span>{product.sku}</span><span>{product.category}</span></div>
              <h2><a href={`/products/${product.product_id}${query?`?${query}`:""}`}>{product.name}</a></h2>
              <dl className="product-facts"><div><dt>Base price</dt><dd>{new Intl.NumberFormat("vi-VN").format(product.base_unit_price_vnd)} ₫</dd></div><div><dt>Minimum order</dt><dd>{product.min_order_quantity} garments</dd></div></dl>
              <a className="product-action" href={`/products/${product.product_id}${query?`?${query}`:""}`}>View product <span aria-hidden="true">→</span></a>
            </div>
          </article>)}</div>}
        <nav className="pagination" aria-label="Catalog pages">
          {data.page>1&&<a href={pageHref(data.page-1)}>Previous</a>}
          <span>Page {data.page} of {Math.max(1,Math.ceil(data.total/data.pageSize))}</span>
          {data.page*data.pageSize<data.total&&<a href={pageHref(data.page+1)}>Next</a>}
        </nav></>}
    </div>
  </section>;
}
