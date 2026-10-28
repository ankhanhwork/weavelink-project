"use client";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

type Product = {product_id:string;sku:string;name:string|null;category:string|null;status:string;base_unit_price_vnd:number|null;current_version:number;updated_at:string;min_order_quantity:number|null;max_units_per_order:number|null};
type Result = {products:Product[];total:number;page:number;pageSize:number};
export function ProductList() {
  const [data,setData]=useState<Result|null>(null), [error,setError]=useState(""), [query,setQuery]=useState(""), [status,setStatus]=useState("");
  useEffect(()=>{
    const controller=new AbortController(), params=new URLSearchParams(window.location.search);
    setQuery(params.get("q")??""); setStatus(params.get("status")??"");
    fetch(`/api/admin/products${params.size?`?${params}`:""}`,{signal:controller.signal,cache:"no-store"}).then(async response=>{
      const body=await response.json(); if(!response.ok)throw new Error(body.error?.message??"Products unavailable."); setData(body);
    }).catch(error=>{if(error.name!=="AbortError")setError(error.message);});
    return ()=>controller.abort();
  },[]);
  function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();const params=new URLSearchParams();if(query.trim())params.set("q",query.trim());if(status)params.set("status",status);window.location.assign(`/admin/products${params.size?`?${params}`:""}`);}
  function pageHref(page:number){const params=new URLSearchParams(window.location.search);params.set("page",String(page));return `/admin/products?${params}`;}
  function statusHref(next:string){const params=new URLSearchParams();if(query.trim())params.set("q",query.trim());if(next)params.set("status",next);return `/admin/products${params.size?`?${params}`:""}`;}
  return <section aria-label="Product list"><nav className="admin-tabs" aria-label="Filter by product status">{["", "Draft", "Published", "Hidden", "Archived"].map(value=><a key={value||"all"} href={statusHref(value)} aria-current={status===value?"page":undefined}>{value||"All"}</a>)}</nav><form className="admin-filters" onSubmit={submit}>
    <label>Search<input type="search" value={query} maxLength={100} onChange={event=>setQuery(event.target.value)} placeholder="Name or SKU" /></label>
    <button type="submit">Search</button><a href="/admin/products">Clear filters</a>
  </form>
  {error?<p className="admin-message" role="alert">{error}</p>:null}{!data&&!error?<p className="admin-message" role="status">Loading products…</p>:null}
  {data&&<><div className="admin-results-heading"><p className="admin-count" aria-live="polite">{data.total} {data.total===1?"product":"products"}</p><span>{status || "All statuses"}</span></div><div className="admin-table-wrap" role="region" aria-label="Products table" tabIndex={0}><table className="admin-table"><thead><tr><th scope="col">Product</th><th scope="col">Category</th><th scope="col">Base price</th><th scope="col">Capacity</th><th scope="col">MOQ</th><th scope="col">Status</th><th scope="col">Version</th><th scope="col">Updated</th></tr></thead><tbody>
    {data.products.map(product=><tr key={product.product_id}><td><div className="admin-product"><span className="admin-product-icon" aria-hidden="true">◇</span><span><strong>{product.name??"Unnamed draft"}</strong><small>{product.sku}</small></span></div></td><td>{product.category??"—"}</td><td>{product.base_unit_price_vnd===null?"—":`${new Intl.NumberFormat("vi-VN").format(product.base_unit_price_vnd)} ₫`}</td><td>{product.max_units_per_order??"—"}</td><td>{product.min_order_quantity??"—"}</td><td><span className={`admin-badge status-${product.status.toLowerCase()}`}>{product.status}</span></td><td>{product.current_version}</td><td>{new Intl.DateTimeFormat("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",dateStyle:"medium",timeStyle:"short"}).format(new Date(product.updated_at))}</td></tr>)}
    </tbody></table></div>{data.products.length===0&&<p className="admin-message admin-empty">No products match the filters. <a href="/admin/products">Clear filters</a></p>}<nav className="admin-pagination" aria-label="Product pages">{data.page>1&&<a href={pageHref(data.page-1)}>Previous</a>}<span>Page {data.page} of {Math.max(1,Math.ceil(data.total/data.pageSize))}</span>{data.page*data.pageSize<data.total&&<a href={pageHref(data.page+1)}>Next</a>}</nav></>}
  </section>;
}
