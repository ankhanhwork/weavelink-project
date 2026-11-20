"use client";
import {useEffect,useRef,useState} from "react";
import {previewSupport} from "../../../../../packages/domain/design/calibration";
import type {Placement} from "../../../../../packages/domain/design/model";
import {requestStates} from "../../../../../packages/domain/design/request";
import {PhotoPreview} from "./new/photo-preview";
type Card={design_id:string;product_id:string;product_version_id:string;source:string;placements:Placement[];name:string;status:string;current_version:number;updated_at:string;print_method_name:string|null;configuration_json:{color:string;material:string;print_method:string}};
type RequestCard={request_id:string;product_id:string;name:string;state:string;version:number;created_at:string};
export function DesignGallery(){
  const [items,setItems]=useState<Card[]>([]),[total,setTotal]=useState(0),[page,setPage]=useState(1),[busy,setBusy]=useState(true),[error,setError]=useState(""),[attempt,setAttempt]=useState(0);
  const [products,setProducts]=useState<{product_id:string;name:string}[]>([]),[product,setProduct]=useState("");
  const [requested,setRequested]=useState(false),[requests,setRequests]=useState<RequestCard[]>([]),[status,setStatus]=useState("");
  useEffect(()=>{
    const controller=new AbortController();setBusy(true);setError("");
    const params=new URLSearchParams(window.location.search);if(!params.has("page"))params.set("page",String(page));
    setRequested(params.get("tab")==="requested");setStatus(params.get("status")??"");
    fetch(`/api/designs?${params}`,{signal:controller.signal,cache:"no-store"}).then(async r=>{const b=await r.json();if(!r.ok)throw new Error(`${b.error.code}: ${b.error.message} · ${b.error.request_id}`);return b;}).then(b=>{if(!controller.signal.aborted){setItems(b.designs??[]);setRequests(b.requests??[]);setTotal(b.total);setProducts(b.products);setProduct(params.get("product_id")??"");}}).catch(e=>{if(!controller.signal.aborted)setError(e.message);}).finally(()=>{if(!controller.signal.aborted)setBusy(false);});
    return()=>controller.abort();
  },[page,attempt]);
  function filter(field:"product_id"|"status",value:string){
    const url=new URL(window.location.href);if(value)url.searchParams.set(field,value);else url.searchParams.delete(field);
    url.searchParams.set("page","1");window.history.replaceState(null,"",url);
    if(field==="product_id")setProduct(value);else setStatus(value);setPage(1);setAttempt(n=>n+1);
  }
  function go(next:number){const url=new URL(window.location.href);url.searchParams.set("page",String(next));window.history.replaceState(null,"",url);setPage(next);}
  useEffect(()=>{const p=Number(new URLSearchParams(window.location.search).get("page")??1);if(Number.isInteger(p)&&p>0&&p<=10000)setPage(p);},[]);
  return <main className="design-page"><nav className="catalog-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span>My designs</span></nav><div className="design-heading"><div><p className="detail-kicker">YOUR IMMUTABLE DESIGN VERSIONS</p><h1>My designs</h1><p>Self-created designs and Dony support requests. Existing order snapshots keep their exact version.</p></div><a className="design-link-button" href="/catalog">New design</a></div>
    <nav className="design-gallery-tabs" aria-label="Design provenance"><a href="/designs?tab=saved" aria-current={!requested?"page":undefined}>Saved</a><a href="/designs?tab=requested" aria-current={requested?"page":undefined}>Requested</a></nav>
    <label className="design-gallery-filter">Product<select disabled={busy} value={product} onChange={e=>filter("product_id",e.target.value)}><option value="">All owned products</option>{products.map(p=><option key={p.product_id} value={p.product_id}>{p.name}</option>)}</select></label>
    <label className="design-gallery-filter">Status<select aria-label="Status" disabled={busy} value={status} onChange={e=>filter("status",e.target.value)}><option value="">All statuses</option>{(requested?requestStates:["Saved"]).map(s=><option key={s} value={s}>{s}</option>)}</select></label>
    {error?<div role="alert" className="design-alert"><p>{error}</p><button onClick={()=>setAttempt(attempt+1)}>Retry</button><a href="/login?return_to=%2Fdesigns">Sign in again</a></div>:busy?<p role="status">Loading your designs…</p>:<>
      {requested?<div className="design-gallery-grid">{!requests.length?<section className="design-panel"><h2>No matching requests</h2><p>Select a Published product to request design support.</p><a href="/catalog">Browse Catalog</a></section>:requests.map(r=><article className="design-panel" key={r.request_id}><span className="design-badge">{r.state} · v{r.version}</span><h2>{r.name}</h2><p>Submitted {new Date(r.created_at).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})}</p><a className="design-link-button" href={`/design-requests/${r.request_id}?${new URLSearchParams({return_to:`/designs?${new URLSearchParams({tab:"requested",page:String(page),...(product?{product_id:product}:{}),...(status?{status}:{})})}`})}`}>View request</a></article>)}</div>:!items.length?<section className="design-panel"><h2>No matching saved designs</h2><p>Choose a Published product and save your first design.</p><a href="/catalog">Browse Catalog</a></section>:<div className="design-gallery-grid">{items.map(d=><article className="design-panel" key={d.design_id}><span className="design-badge">{d.status} · v{d.current_version}</span><h2>{d.name}</h2><p>{d.configuration_json.color} · {d.configuration_json.material}<br/>{d.print_method_name??"Print method unavailable"}</p><small>Updated {new Date(d.updated_at).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})}</small><SavedPreview design={d}/><div className="design-actions">{d.source==="CustomerUploaded"&&<a className="design-link-button" href={`/designs/new?${new URLSearchParams({product_id:d.product_id,design_id:d.design_id,return_to:`/designs?${new URLSearchParams({tab:"saved",page:String(page),...(product?{product_id:product}:{}),...(status?{status}:{})})}`})}`}>Edit / restore versions</a>}<a className="design-link-button" href={`/designs/${d.design_id}?tab=feedback`}>View design</a><a className="design-link-button" href={`/orders/new?design_id=${d.design_id}`}>Create order</a></div></article>)}</div>}
      <nav className="design-pagination" aria-label="Design pages"><button disabled={page===1} onClick={()=>go(page-1)}>Previous</button><span>Page {page} · {total} {requested?"requests":"designs"}</span><button disabled={page*12>=total} onClick={()=>go(page+1)}>Next</button></nav>
    </>}
  </main>;
}

function SavedPreview({design:d}:{design:Card}){
  const target=useRef<HTMLDivElement>(null),[visible,setVisible]=useState(false);
  useEffect(()=>{
    if(!target.current)return;
    if(!("IntersectionObserver" in window)){setVisible(true);return;}
    const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){setVisible(true);observer.disconnect();}},{rootMargin:"200px"});
    observer.observe(target.current);return()=>observer.disconnect();
  },[]);
  const support=previewSupport(d.product_id,d.product_version_id,d.configuration_json);
  return <div ref={target} style={{minHeight:support.colour?200:undefined}}>{support.colour?visible?<PhotoPreview compact configuration={{...d.configuration_json,placements:d.placements}} artworks={d.placements.map(p=>({id:p.asset_id,url:`/api/designs/images/${p.asset_id}`}))} colour={support.colour} revision={d.current_version}/>:<p role="status">Preview loads when this card is visible.</p>:<p className="design-note">{support.reason}</p>}</div>;
}
