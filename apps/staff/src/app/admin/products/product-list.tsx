"use client";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

type Product = {product_id:string;sku:string;name:string|null;category:string|null;status:string;base_unit_price_vnd:number|null;current_version:number;updated_at:string;min_order_quantity:number|null;max_units_per_order:number|null};
type Result = {products:Product[];total:number;page:number;pageSize:number};
export function ProductList() {
  const [data,setData]=useState<Result|null>(null), [error,setError]=useState(""), [query,setQuery]=useState(""), [status,setStatus]=useState("");
  const [busy,setBusy]=useState(false),[origin,setOrigin]=useState("/admin/products"),attempts=useRef<Record<string,string>>({});
  const [sort,setSort]=useState("");
  useEffect(()=>{
    const controller=new AbortController(), params=new URLSearchParams(window.location.search);
    setOrigin(`/admin/products${window.location.search}`);
    setSort(params.get("sort")??"");
    setQuery(params.get("q")??""); setStatus(params.get("status")??"");
    fetch(`/api/admin/products${params.size?`?${params}`:""}`,{signal:controller.signal,cache:"no-store"}).then(async response=>{
      const body=await response.json(); if(!response.ok)throw new Error(body.error?.message??"Products unavailable."); setData(body);
    }).catch(error=>{if(error.name!=="AbortError")setError(error.message);});
    return ()=>controller.abort();
  },[]);
  function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();const params=new URLSearchParams();if(query.trim())params.set("q",query.trim());if(status)params.set("status",status);if(sort)params.set("sort",sort);window.location.assign(`/admin/products${params.size?`?${params}`:""}`);}
  function pageHref(page:number){const params=new URLSearchParams(window.location.search);params.set("page",String(page));return `/admin/products?${params}`;}
  function statusHref(next:string){const params=new URLSearchParams();if(query.trim())params.set("q",query.trim());if(next)params.set("status",next);if(sort)params.set("sort",sort);return `/admin/products${params.size?`?${params}`:""}`;}
  async function action(product:Product,action:string){
    if(busy||!window.confirm(action==="archive"?"Archive permanently? The product immediately leaves the public catalog; historical references remain.":action==="delete"?"Permanently delete this never-published Draft?":`${action==="publish"?"Publish":"Hide"} ${product.name??product.sku}?`))return;
    const identity=`${product.product_id}:${product.current_version}:${action}`;
    const key=attempts.current[identity]??crypto.randomUUID();attempts.current[identity]=key;setBusy(true);setError("");
    try{const r=await fetch(`/api/admin/products/${product.product_id}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({key,expected_version:product.current_version,action,confirmed:true})});const b=await r.json();if(!r.ok)throw new Error(`${b.error.code}: ${b.error.message} [${b.error.request_id}]`);window.location.reload();}catch(e){setError(e instanceof Error?e.message:"Action failed.");}finally{setBusy(false);}
  }
  return <section aria-label="Product list"><nav className="admin-tabs" aria-label="Filter by product status">{["", "Draft", "Published", "Hidden", "Archived"].map(value=><a key={value||"all"} href={statusHref(value)} aria-current={status===value?"page":undefined}>{value||"All"}</a>)}</nav><form className="admin-filters" onSubmit={submit}>
    <label>Search<input type="search" value={query} maxLength={100} onChange={event=>setQuery(event.target.value)} placeholder="Name or SKU" /></label>
    <label>Sort by<select value={sort} onChange={e=>setSort(e.target.value)}><option value="">Last updated</option><option value="name">Name</option><option value="unit_price_vnd">Base price</option><option value="created_at">Date added</option></select></label><button type="submit">Search</button><a href="/admin/products">Clear filters</a><a href={`/admin/products/new?from=${encodeURIComponent(origin)}`}>Create product</a>
  </form>
  {error?<p className="admin-message" role="alert">{error}</p>:null}{!data&&!error?<p className="admin-message" role="status">Loading products…</p>:null}
  {data&&<><div className="admin-results-heading"><p className="admin-count" aria-live="polite">{data.total} {data.total===1?"product":"products"}</p><span>{status || "All statuses"}</span></div><div className="admin-table-wrap" role="region" aria-label="Products table" tabIndex={0}><table className="admin-table"><thead><tr><th scope="col">Product</th><th scope="col">Category</th><th scope="col">Base price</th><th scope="col">Capacity</th><th scope="col">MOQ</th><th scope="col">Status</th><th scope="col">Version</th><th scope="col">Updated</th><th scope="col">Actions</th></tr></thead><tbody>
    {data.products.map(product=><tr key={product.product_id}><td><div className="admin-product"><span className="admin-product-icon" aria-hidden="true">◇</span><span><strong>{product.name??"Unnamed draft"}</strong><small>{product.sku}</small></span></div></td><td>{product.category??"—"}</td><td>{product.base_unit_price_vnd===null?"—":`${new Intl.NumberFormat("vi-VN").format(product.base_unit_price_vnd)} ₫`}</td><td>{product.max_units_per_order??"—"}</td><td>{product.min_order_quantity??"—"}</td><td><span className={`admin-badge status-${product.status.toLowerCase()}`}>{product.status}</span></td><td>{product.current_version}</td><td>{new Intl.DateTimeFormat("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",dateStyle:"medium",timeStyle:"short"}).format(new Date(product.updated_at))}</td><td><a href={`/admin/products/${product.product_id}/edit?from=${encodeURIComponent(`/admin/products${window.location.search}`)}`}>View / edit</a><a href={`/admin/products/${product.product_id}/design-rules?from=${encodeURIComponent(origin)}`}>Design rules</a>{product.status!=="Archived"&&<div className="row-actions">{(product.status==="Published"?["hide","archive"]:product.status==="Hidden"?["publish","archive"]:["publish","delete"]).map(value=><button key={value} type="button" disabled={busy} onClick={()=>void action(product,value)}>{({publish:"Publish",hide:"Hide",archive:"Archive",delete:"Delete Draft"})[value]}</button>)}</div>}</td></tr>)}
    </tbody></table></div>{data.products.length===0&&<p className="admin-message admin-empty">No products match the filters. <a href="/admin/products">Clear filters</a><a href={`/admin/products/new?from=${encodeURIComponent(origin)}`}>Create product</a></p>}<nav className="admin-pagination" aria-label="Product pages">{data.page>1&&<a href={pageHref(data.page-1)}>Previous</a>}<span>Page {data.page} of {Math.max(1,Math.ceil(data.total/data.pageSize))}</span>{data.page*data.pageSize<data.total&&<a href={pageHref(data.page+1)}>Next</a>}</nav></>}
  </section>;
}
