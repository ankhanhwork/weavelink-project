"use client";
import {useEffect,useState} from "react";
type Card={design_id:string;product_id:string;name:string;status:string;current_version:number;updated_at:string;print_method_name:string|null;configuration_json:{color:string;material:string;print_method:string}};
export function DesignGallery(){
  const [items,setItems]=useState<Card[]>([]),[total,setTotal]=useState(0),[page,setPage]=useState(1),[busy,setBusy]=useState(true),[error,setError]=useState(""),[attempt,setAttempt]=useState(0);
  const [products,setProducts]=useState<{product_id:string;name:string}[]>([]),[product,setProduct]=useState("");
  useEffect(()=>{
    const controller=new AbortController();setBusy(true);setError("");
    const params=new URLSearchParams(window.location.search);if(!params.has("page"))params.set("page",String(page));
    fetch(`/api/designs?${params}`,{signal:controller.signal,cache:"no-store"}).then(async r=>{const b=await r.json();if(!r.ok)throw new Error(`${b.error.code}: ${b.error.message} · ${b.error.request_id}`);return b;}).then(b=>{if(!controller.signal.aborted){setItems(b.designs);setTotal(b.total);setProducts(b.products);setProduct(params.get("product_id")??"");}}).catch(e=>{if(!controller.signal.aborted)setError(e.message);}).finally(()=>{if(!controller.signal.aborted)setBusy(false);});
    return()=>controller.abort();
  },[page,attempt]);
  function go(next:number){const url=new URL(window.location.href);url.searchParams.set("page",String(next));window.history.replaceState(null,"",url);setPage(next);}
  useEffect(()=>{const p=Number(new URLSearchParams(window.location.search).get("page")??1);if(Number.isInteger(p)&&p>0&&p<=10000)setPage(p);},[]);
  return <main className="design-page"><nav className="catalog-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span>/ My designs</span></nav><div className="design-heading"><div><p className="detail-kicker">YOUR IMMUTABLE DESIGN VERSIONS</p><h1>My designs</h1><p>Self-created designs. Existing order snapshots keep their exact version.</p></div><a className="design-link-button" href="/catalog">New design</a></div>
    <div className="design-gallery-tabs"><strong>Saved</strong><span>Requested — service workflow not available yet</span></div>
    <label className="design-gallery-filter">Product<select disabled={busy} value={product} onChange={e=>{const url=new URL(window.location.href);if(e.target.value)url.searchParams.set("product_id",e.target.value);else url.searchParams.delete("product_id");url.searchParams.set("page","1");window.history.replaceState(null,"",url);setProduct(e.target.value);setPage(1);setAttempt(n=>n+1);}}><option value="">All owned products</option>{products.map(p=><option key={p.product_id} value={p.product_id}>{p.name}</option>)}</select></label>
    {error?<div role="alert" className="design-alert"><p>{error}</p><button onClick={()=>setAttempt(attempt+1)}>Retry</button><a href="/login?return_to=%2Fdesigns">Sign in again</a></div>:busy?<p role="status">Loading your designs…</p>:<>
      {!items.length?<section className="design-panel"><h2>No matching saved designs</h2><p>Choose a Published product and save your first design.</p><a href="/catalog">Browse Catalog</a></section>:<div className="design-gallery-grid">{items.map(d=><article className="design-panel" key={d.design_id}><span className="design-badge">{d.status} · v{d.current_version}</span><h2>{d.name}</h2><p>{d.configuration_json.color} · {d.configuration_json.material}<br/>{d.print_method_name??"Print method unavailable"}</p><small>Updated {new Date(d.updated_at).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})}</small><p>Garment preview awaits image calibration.</p><a className="design-link-button" href={`/designs/new?${new URLSearchParams({product_id:d.product_id,design_id:d.design_id,return_to:`/designs?${new URLSearchParams({tab:"saved",page:String(page),...(product?{product_id:product}:{})})}`})}`}>Edit / restore versions</a><p className="design-note">Checkout awaits MFG-06.</p></article>)}</div>}
      <nav className="design-pagination" aria-label="Design pages"><button disabled={page===1} onClick={()=>go(page-1)}>Previous</button><span>Page {page} · {total} designs</span><button disabled={page*12>=total} onClick={()=>go(page+1)}>Next</button></nav>
    </>}
  </main>;
}
