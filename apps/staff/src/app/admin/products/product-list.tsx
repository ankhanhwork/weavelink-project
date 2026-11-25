"use client";
import { TableFooter } from "../../table-kit";
import {useEffect,useRef,useState,useLayoutEffect,type CSSProperties} from "react";
import type { FormEvent } from "react";

type Product = {product_id:string;sku:string;name:string|null;category:string|null;status:string;base_unit_price_vnd:number|null;price_from?:number|null;price_tier?:number|null;price_material?:number|null;current_version:number;updated_at:string;min_order_quantity:number|null;max_units_per_order:number|null};
type Result = {products:Product[];total:number;page:number;pageSize:number;status_counts:Record<string,number>;categories:string[]};
const number = new Intl.NumberFormat("en-US");
const stamp = (value:string) => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US",{timeZone:"Asia/Ho_Chi_Minh",day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date(value)).map(p=>[p.type,p.value]));
  return `${parts.day} ${parts.month} ${parts.year}, ${parts.hour}:${parts.minute}`;
};
export function ProductList() {
  const [data,setData]=useState<Result|null>(null), [error,setError]=useState(""), [query,setQuery]=useState(""), [status,setStatus]=useState(""), [category,setCategory]=useState("");
  const [busy,setBusy]=useState(false),[origin,setOrigin]=useState("/admin/products"),attempts=useRef<Record<string,string>>({});
  const [sort,setSort]=useState(""),[pageSize,setPageSize]=useState(""),[thumbs,setThumbs]=useState<Record<string,string|null>>({});
  const [search,setSearch]=useState<string|null>(null);
  useEffect(()=>{
    const params=new URLSearchParams(window.location.search);
    setOrigin(`/admin/products${window.location.search}`);
    setSort(params.get("sort")??"");
    setQuery(params.get("q")??""); setStatus(params.get("status")??""); setCategory(params.get("category")??""); setPageSize(params.get("page_size")??"");setSearch(window.location.search);
  },[]);
  useEffect(()=>{
    if(search===null)return;
    const controller=new AbortController(), params=new URLSearchParams(search);setOrigin(`/admin/products${search}`);
    fetch(`/api/admin/products${params.size?`?${params}`:""}`,{signal:controller.signal,cache:"no-store"}).then(async response=>{
      const body=await response.json(); if(!response.ok)throw new Error(body.error?.message??"Products unavailable."); setData(body);
    }).catch(error=>{if(error.name!=="AbortError")setError(error.message);});
    return ()=>controller.abort();
  },[search]);
  // Filters apply as the user types or picks (debounced); the URL stays shareable.
  useEffect(()=>{
    if(search===null)return;const t=setTimeout(()=>{const next=new URL(link(),window.location.origin).search;if(next!==search){history.replaceState(null,"",`/admin/products${next}`);setSearch(next);}},400);return()=>clearTimeout(t);
  },[query,category,sort]);
  // shortcut: the read-only list role cannot read product_images, so cover images load per row from the detail API (3 at a time); grant it read access and return the cover id in the list when the owner approves a migration.
  useEffect(()=>{
    if(!data)return;const c=new AbortController(),queue=data.products.map(p=>p.product_id);
    const worker=async()=>{for(let id=queue.shift();id;id=queue.shift()){try{const r=await fetch(`/api/admin/products/${id}`,{signal:c.signal,cache:"no-store"});const b=await r.json();const asset=b.product?.image_asset_ids?.[0]??null;setThumbs(t=>({...t,[id!]:asset}));}catch{}}};
    void Promise.all([worker(),worker(),worker()]);return()=>c.abort();
  },[data]);
  // Close an open row menu when the user clicks elsewhere.
  useEffect(()=>{const close=(e:PointerEvent)=>{document.querySelectorAll<HTMLDetailsElement>("details.pl-menu[open]").forEach(d=>{if(!d.contains(e.target as Node))d.open=false;});};document.addEventListener("pointerdown",close);return()=>document.removeEventListener("pointerdown",close);},[]);
  function link(over:Record<string,string>={}){const values:Record<string,string>={q:query.trim(),status,category,sort,page_size:pageSize,...over};const params=new URLSearchParams();for(const [k,v] of Object.entries(values))if(v)params.set(k,v);return `/admin/products${params.size?`?${params}`:""}`;}
  function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();}
  function pageHref(page:number){const params=new URLSearchParams(window.location.search);params.set("page",String(page));return `/admin/products?${params}`;}
  const statusHref=(next:string)=>link({status:next});
  // Tabs switch in place (no reload) so the underline can glide to the chosen tab; the URL still updates for sharing.
  const tabsRef=useRef<HTMLElement>(null),[ink,setInk]=useState<CSSProperties>({opacity:0});
  function pickStatus(next:string){const href=statusHref(next);setStatus(next);history.pushState(null,"",href);setSearch(new URL(href,window.location.origin).search);}
  useEffect(()=>{const back=()=>{setStatus(new URLSearchParams(window.location.search).get("status")??"");setSearch(window.location.search);};window.addEventListener("popstate",back);return()=>window.removeEventListener("popstate",back);},[]);
  useLayoutEffect(()=>{const place=()=>{const nav=tabsRef.current,a=nav?.querySelector<HTMLElement>('a[aria-current="page"]');if(!nav||!a)return setInk({opacity:0});setInk({width:a.offsetWidth,transform:`translateX(${a.offsetLeft}px)`,opacity:1});nav.scrollTo({left:a.offsetLeft-(nav.clientWidth-a.offsetWidth)/2,behavior:"smooth"});};place();window.addEventListener("resize",place);return()=>window.removeEventListener("resize",place);},[status,data]);
  async function action(product:Product,action:string){
    if(busy||!window.confirm(action==="archive"?"Archive permanently? The product immediately leaves the public catalog; historical references remain.":action==="delete"?"Permanently delete this never-published Draft?":`${action==="publish"?"Publish":"Hide"} ${product.name??product.sku}?`))return;
    const identity=`${product.product_id}:${product.current_version}:${action}`;
    const key=attempts.current[identity]??crypto.randomUUID();attempts.current[identity]=key;setBusy(true);setError("");
    try{const r=await fetch(`/api/admin/products/${product.product_id}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({key,expected_version:product.current_version,action,confirmed:true})});const b=await r.json();if(!r.ok)throw new Error(`${b.error.code}: ${b.error.message} [${b.error.request_id}]`);window.location.reload();}catch(e){setError(e instanceof Error?e.message:"Action failed.");}finally{setBusy(false);}
  }
  const createHref=`/admin/products/new?from=${encodeURIComponent(origin)}`;
  const pages=data?Math.max(1,Math.ceil(data.total/data.pageSize)):1;
  return <section className="products-v2" aria-label="Product list">
    <div className="pl-heading"><div className="admin-intro"><p className="admin-eyebrow">Catalog / <strong>Products</strong></p><h1>Products</h1><p>Manage your configurable garment bases.</p></div><a className="admin-primary-link" href={createHref}><span aria-hidden="true">+</span> Create product</a></div>
    <nav ref={tabsRef} className="admin-tabs has-ink" aria-label="Filter by product status">{["", "Draft", "Published", "Hidden", "Archived"].map(value=><a key={value||"all"} href={statusHref(value)} aria-current={status===value?"page":undefined} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.button!==0)return;e.preventDefault();pickStatus(value);}}>{value||"All"}{data&&<span className="admin-tab-count">{value?data.status_counts[value]??0:Object.values(data.status_counts).reduce((a,b)=>a+b,0)}</span>}</a>)}<span className="admin-tabs-ink" aria-hidden="true" style={ink}/></nav>
    <form className="pl-filters tb-toolbar" onSubmit={submit}>
      <label className="pl-search tb-search"><span className="tb-label">Search</span><input type="search" value={query} maxLength={100} onChange={event=>setQuery(event.target.value)} placeholder="Search by name or SKU" /></label>
      <label className="pl-select tb-chip tb-ico-box"><span className="tb-label">Category</span><select value={category} onChange={e=>setCategory(e.target.value)}><option value="">All categories</option>{category&&!data?.categories.includes(category)&&<option value={category}>{category}</option>}{data?.categories.map(c=><option key={c} value={c}>{c}</option>)}</select></label>
      <label className="pl-select tb-chip tb-prefix tb-ico-sort"><span className="tb-label">Sort</span><select value={sort} onChange={e=>setSort(e.target.value)}><option value="">Last updated</option><option value="name">Name</option><option value="unit_price_vnd">Base price</option><option value="created_at">Date added</option></select></label>
      <a className="filter-clear" href="/admin/products">Clear filters</a>
    </form>
    {error?<p className="admin-message" role="alert">{error}</p>:null}{!data&&!error?<p className="admin-message" role="status">Loading products…</p>:null}
    {data&&<><div className="admin-results-heading"><p className="admin-count" aria-live="polite">{data.total} {data.total===1?"product":"products"}</p><span>{status || "All statuses"}</span></div>
    <div className="admin-table-wrap" role="region" aria-label="Products table" tabIndex={0}><table className="admin-table" data-cards><thead><tr><th scope="col">Product</th><th scope="col">Category</th><th scope="col" className="num">From price · catalog (VND)</th><th scope="col" className="num">Per order capacity</th><th scope="col" className="num">MOQ</th><th scope="col">Status</th><th scope="col" className="num">Version</th><th scope="col">Last updated</th><th scope="col"><span className="visually-hidden">Actions</span></th></tr></thead><tbody>
    {data.products.map(product=>{const label=product.name??product.sku;const items=product.status==="Published"?["hide","archive"]:product.status==="Hidden"?["publish","archive"]:product.status==="Draft"?["publish","delete"]:[];
      return <tr key={product.product_id}><td><div className="admin-product">{thumbs[product.product_id]?<img className="admin-product-thumb" src={`/api/admin/products/images/${thumbs[product.product_id]}`} alt="" loading="lazy"/>:<span className="admin-product-icon" aria-hidden="true">◇</span>}<span><strong>{product.name??"Unnamed draft"}</strong><small>{product.sku}</small></span></div></td>
      <td>{product.category??"—"}</td><td className="num">{product.price_from==null?(product.base_unit_price_vnd===null?"—":number.format(product.base_unit_price_vnd)):<>{number.format(product.price_from)}<small className="pl-price-parts"><span>tier</span> {number.format(product.price_tier??0)} + <span>fabric</span> {number.format(product.price_material??0)}</small></>}</td><td className="num">{product.max_units_per_order===null?"—":number.format(product.max_units_per_order)}</td><td className="num">{product.min_order_quantity??"—"}</td>
      <td><span className={`admin-badge status-${product.status.toLowerCase()}`}><i aria-hidden="true"/>{product.status}</span></td><td className="num">{product.current_version}</td><td>{stamp(product.updated_at)}</td>
      <td className="pl-actions"><details className="pl-menu"><summary aria-label={`Actions for ${label}`}><span aria-hidden="true">•••</span></summary><div className="pl-menu-panel">
        <a href={`/admin/products/${product.product_id}/edit?from=${encodeURIComponent(origin)}`}>Edit content</a><a href={`/admin/products/${product.product_id}/design-rules?from=${encodeURIComponent(origin)}`}>Edit design rules</a>
        {items.length>0&&<hr/>}{items.map(value=><button key={value} type="button" disabled={busy} onClick={()=>void action(product,value)}>{({publish:"Publish",hide:"Hide",archive:"Archive",delete:"Delete"})[value]}</button>)}
        {product.status!=="Draft"&&<><hr/><button type="button" className="pl-delete" disabled aria-describedby={`delete-note-${product.product_id}`}>Delete</button><small id={`delete-note-${product.product_id}`}>Only unused, never published draft products can be permanently deleted.</small></>}
      </div></details></td></tr>;})}
    </tbody></table></div>{data.products.length===0&&<p className="admin-message admin-empty">No products match the filters. <a href="/admin/products">Clear filters</a><a className="admin-primary-link" href={createHref}>Create product</a></p>}
    <TableFooter page={data.page} pageSize={data.pageSize} total={data.total} sizes={[10,20,50,100]} onSize={n=>window.location.assign(link({page_size:String(n)}))} onPage={p=>window.location.assign(pageHref(p))}/>
    <p className="pl-note">Archiving a product preserves its history. Hard delete is only available for draft products that have never been published and are not used in any orders.</p></>}
  </section>;
}
