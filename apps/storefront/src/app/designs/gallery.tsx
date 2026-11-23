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
  // Card/table choice is a per-browser convenience.
  const [layout,setLayout]=useState<"grid"|"table">("grid");
  useEffect(()=>{try{if(localStorage.getItem("designs-layout")==="table")setLayout("table");}catch{}},[]);
  const chooseLayout=(v:"grid"|"table")=>{setLayout(v);try{localStorage.setItem("designs-layout",v);}catch{}};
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
  // S25 (Printify "My products" style): one record per design; each save is a version inside it (S20 history).
  const back=(tab:string)=>`/designs?${new URLSearchParams({tab,page:String(page),...(product?{product_id:product}:{}),...(status?{status}:{})})}`;
  const edit=(d:Card)=>`/designs/new?${new URLSearchParams({product_id:d.product_id,design_id:d.design_id,return_to:back("saved")})}`;
  const when=(t:string)=>new Date(t).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",dateStyle:"short",timeStyle:"short"});
  const actions=(d:Card)=><>{d.source==="CustomerUploaded"&&<a className="dg-btn dg-primary" href={edit(d)}>Edit</a>}<a className="dg-btn" href={`/orders/new?design_id=${d.design_id}`}>Order</a><details className="dg-more"><summary aria-label="More actions">•••</summary><div><a href={`/designs/${d.design_id}?tab=feedback`}>View details &amp; versions</a>{d.source==="CustomerUploaded"&&<a href={edit(d)}>Restore an earlier version</a>}</div></details></>;
  return <main className="design-page dg-page">
    <nav className="catalog-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">My designs</span></nav>
    <header className="dg-heading"><div><h1>My designs</h1><p>Each design keeps every saved version; orders keep the exact version they used.</p></div><a className="dg-btn dg-primary" href="/catalog">+ New design</a></header>
    <div className="dg-toolbar">
      <nav className="dg-tabs" aria-label="Design provenance"><a href="/designs?tab=saved" aria-current={!requested?"page":undefined}>Saved</a><a href="/designs?tab=requested" aria-current={requested?"page":undefined}>Requested</a></nav>
      <div className="dg-filters">
        <label>Product<select disabled={busy} value={product} onChange={e=>filter("product_id",e.target.value)}><option value="">All products</option>{products.map(p=><option key={p.product_id} value={p.product_id}>{p.name}</option>)}</select></label>
        <label>Status<select aria-label="Status" disabled={busy} value={status} onChange={e=>filter("status",e.target.value)}><option value="">All statuses</option>{(requested?requestStates:["Saved"]).map(s=><option key={s} value={s}>{s}</option>)}</select></label>
        {!requested&&<div className="dg-view" role="group" aria-label="Layout"><button type="button" aria-pressed={layout==="grid"} aria-label="Card view" title="Card view" onClick={()=>chooseLayout("grid")}>▦</button><button type="button" aria-pressed={layout==="table"} aria-label="Table view" title="Table view" onClick={()=>chooseLayout("table")}>☰</button></div>}
      </div>
    </div>
    {error?<div role="alert" className="design-alert"><p>{error}</p><button onClick={()=>setAttempt(attempt+1)}>Retry</button><a href="/login?return_to=%2Fdesigns">Sign in again</a></div>:busy?<p role="status" className="dg-empty">Loading your designs…</p>:<>
      {requested?(!requests.length?<section className="dg-empty"><h2>No matching requests</h2><p>Ask Dony to design for you from a product page.</p><a className="dg-btn" href="/catalog">Browse catalog</a></section>
        :<div className="dg-grid">{requests.map(r=><article className="dg-card" key={r.request_id}><div className="dg-card-body"><span className="dg-badge">{r.state} · v{r.version}</span><h2>{r.name}</h2><p>Submitted {when(r.created_at)}</p></div><div className="dg-card-actions"><a className="dg-btn dg-primary" href={`/design-requests/${r.request_id}?${new URLSearchParams({return_to:back("requested")})}`}>View request</a></div></article>)}</div>)
      :!items.length?<section className="dg-empty"><h2>No saved designs yet</h2><p>Pick a garment in the catalog and start your first design.</p><a className="dg-btn dg-primary" href="/catalog">Browse catalog</a></section>
      :layout==="grid"?<div className="dg-grid">{items.map(d=><article className="dg-card" key={d.design_id}><a className="dg-card-media" href={d.source==="CustomerUploaded"?edit(d):`/designs/${d.design_id}?tab=feedback`}><SavedPreview design={d}/></a><div className="dg-card-body"><div className="dg-card-meta"><span className="dg-badge">{d.status}</span><span className="dg-version">v{d.current_version}{d.current_version>1?` · ${d.current_version} versions`:""}</span></div><h2>{d.name}</h2><p>{d.configuration_json.material} · {d.configuration_json.color}{d.print_method_name?` · ${d.print_method_name}`:""}</p><small>Updated {when(d.updated_at)}</small></div><div className="dg-card-actions">{actions(d)}</div></article>)}</div>
      :<div className="dg-table-wrap"><table className="dg-table"><thead><tr><th scope="col">Design</th><th scope="col">Fabric · colour</th><th scope="col">Print</th><th scope="col">Version</th><th scope="col">Status</th><th scope="col">Updated</th><th scope="col"><span className="visually-hidden">Actions</span></th></tr></thead><tbody>{items.map(d=><tr key={d.design_id}><td><strong>{d.name}</strong></td><td>{d.configuration_json.material} · {d.configuration_json.color}</td><td>{d.print_method_name??"—"}</td><td>v{d.current_version}</td><td><span className="dg-badge">{d.status}</span></td><td>{when(d.updated_at)}</td><td className="dg-row-actions">{actions(d)}</td></tr>)}</tbody></table></div>}
      <nav className="dg-pagination" aria-label="Design pages"><button disabled={page===1} onClick={()=>go(page-1)}>‹ Previous</button><span>Page {page} · {total} {requested?"requests":"designs"}</span><button disabled={page*12>=total} onClick={()=>go(page+1)}>Next ›</button></nav>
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
  return <div ref={target} className="dg-preview">{support.colour?visible?<PhotoPreview compact configuration={{...d.configuration_json,placements:d.placements}} artworks={d.placements.map(p=>({id:p.asset_id,url:`/api/designs/images/${p.asset_id}`}))} colour={support.colour} revision={d.current_version}/>:<p role="status">Preview loads when this card is visible.</p>:<p className="dg-no-preview"><span aria-hidden="true">👕</span>Preview coming soon</p>}</div>;
}
