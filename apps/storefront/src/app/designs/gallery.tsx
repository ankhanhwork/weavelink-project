"use client";
import {Icon} from "@weavelink/auth/icon";
import {Breadcrumbs} from "../breadcrumbs";
import {Seam} from "../home/seam";
import { TableFooter } from "@weavelink/auth/table-footer";
import {useEffect,useRef,useState} from "react";
import {previewSupport,surfaceFor} from "../../../../../packages/domain/design/calibration";
import type {Photo} from "../../../../../packages/domain/design/model";
import type {Placement} from "../../../../../packages/domain/design/model";
import {requestStates,savedStates} from "../../../../../packages/domain/design/request";
import {PhotoPreview} from "./new/photo-preview";
type Card={source_design_request_id?:string|null;design_version_id?:string;cover_asset_id?:string|null;orderable?:boolean;product_available?:boolean;design_id:string;product_id:string;product_version_id:string;source:string;placements:Placement[];name:string;status:string;current_version:number;updated_at:string;print_method_name:string|null;print_method_code?:string|null;configuration_json:{color:string;material:string;print_method:string};photos?:Photo[];areas?:{side:"Front"|"Back";width_mm:number;height_mm:number}[]};
type RequestCard={request_id:string;product_id:string;name:string;state:string;version:number;created_at:string;cover?:{version_id:string;version:number;asset_id:string|null}|null};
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
    fetch(`/api/designs?${params}`,{signal:controller.signal,cache:"no-store"}).then(async r=>{const b=await r.json();if(!r.ok)throw new Error(`${b.error.code}: ${b.error.message} · ${b.error.request_id}`);return b;}).then(b=>{if(!controller.signal.aborted){const last=Math.max(1,Math.ceil(b.total/b.page_size));if(b.page>last){go(last);return;}setItems(b.designs??[]);setRequests(b.requests??[]);setTotal(b.total);setProducts(b.products);setProduct(params.get("product_id")??"");setBusy(false);}}).catch(e=>{if(!controller.signal.aborted){setError(e.message);setBusy(false);}});
    return()=>controller.abort();
  },[page,attempt]);
  function filter(field:"product_id"|"status",value:string){
    const url=new URL(window.location.href);if(value)url.searchParams.set(field,value);else url.searchParams.delete(field);
    url.searchParams.set("page","1");window.history.replaceState(null,"",url);
    if(field==="product_id")setProduct(value);else setStatus(value);setPage(1);setAttempt(n=>n+1);
  }
  const [size,setSize]=useState(20);
  function resize(next:number){const url=new URL(window.location.href);url.searchParams.set("page_size",String(next));url.searchParams.set("page","1");window.history.replaceState(null,"",url);setSize(next);setPage(1);setAttempt(n=>n+1);}
  function clearFilters(){const url=new URL(window.location.href);url.searchParams.delete("product_id");url.searchParams.delete("status");url.searchParams.set("page","1");window.history.replaceState(null,"",url);setProduct("");setStatus("");setPage(1);setAttempt(n=>n+1);}
  function go(next:number){const url=new URL(window.location.href);url.searchParams.set("page",String(next));window.history.replaceState(null,"",url);setPage(next);}
  useEffect(()=>{const q=new URLSearchParams(window.location.search),p=Number(q.get("page")??1),n=Number(q.get("page_size"));if(Number.isInteger(p)&&p>0&&p<=10000)setPage(p);if([10,20,50].includes(n))setSize(n);},[]);
  // S25 (Printify "My products" style): one record per design; each save is a version inside it (S20 Versions tab).
  // Clicking a row/card opens the one detail screen (editor for own uploads, review page otherwise); Order is the only button.
  const back=(tab:string)=>`/designs?${new URLSearchParams({tab,page:String(page),...(size!==20?{page_size:String(size)}:{}),...(product?{product_id:product}:{}),...(status?{status}:{})})}`;
  // A discontinued product cannot be edited or ordered, so its design card stays read-only.
  const open=(d:Card)=>d.source_design_request_id?`/design-requests/${d.source_design_request_id}?${new URLSearchParams({return_to:back("saved")})}`:d.product_available===false&&d.source==="CustomerUploaded"?null:d.source==="CustomerUploaded"?`/designs/new?${new URLSearchParams({product_id:d.product_id,design_id:d.design_id,return_to:back("saved")})}`:`/designs/${d.design_id}?tab=feedback`;
  const openRequest=(r:(typeof requests)[number])=>`/design-requests/${r.request_id}?${new URLSearchParams({return_to:back("requested")})}`;
  const when=(t:string)=>new Date(t).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",dateStyle:"short",timeStyle:"short"});
  const order=(d:Card)=>d.product_available===false?<span className="dg-stale" title="This product is not on sale right now. The design is kept for your records.">Not available to order</span>:d.orderable===false?d.source_design_request_id?<span className="dg-stale" title="The product changed after Dony delivered this design. Contact Dony for an updated version.">Product updated · contact Dony</span>:<span className="dg-stale" title="The product was updated. Open the design and save it again to order.">Product updated · open to re-save</span>:<a className="dg-btn dg-primary" href={d.source_design_request_id?`/orders/new?design_id=${d.design_id}`:`/designs/new?product_id=${d.product_id}&design_id=${d.design_id}&check=1`} onClick={e=>e.stopPropagation()}>Order</a>;
  const nav=(href:string|null)=>()=>{if(href)window.location.href=href;};
  const key=(href:string|null)=>(e:React.KeyboardEvent)=>{if(href&&e.key==="Enter"){e.preventDefault();window.location.href=href;}};
  return <main className="design-page dg-page">
    <div className="list-hero"><Breadcrumbs trail={[["My designs"]]}/>
    <header className="dg-heading"><div><p className="list-kicker"><span/>My account</p><h1>My designs</h1><p>Each design keeps every saved version; orders keep the exact version they used.</p></div><a className="dg-btn dg-primary" href="/catalog"><span className="dg-plus">+</span>New design</a></header>
    <div className="dg-toolbar">
      <nav className="dg-tabs" aria-label="Design provenance"><a href="/designs?tab=saved" aria-current={!requested?"page":undefined}><b>Saved</b><small>Your own designs, and finished designs Dony made for you</small></a><a href="/designs?tab=requested" aria-current={requested?"page":undefined}><b>Requested</b><small>Work you asked Dony to design</small></a></nav>
      <div className="dg-view" role="group" aria-label="Layout"><button type="button" aria-pressed={layout==="grid"} aria-label="Card view" title="Card view" onClick={()=>chooseLayout("grid")}><Icon name="cards" /></button><button type="button" aria-pressed={layout==="table"} aria-label="Table view" title="Table view" onClick={()=>chooseLayout("table")}><Icon name="list" /></button></div>
    </div>
    <div className="list-filters">
      <label className="list-filters-grow">Product<select disabled={busy} value={product} onChange={e=>filter("product_id",e.target.value)}><option value="">All products</option>{products.map(p=><option key={p.product_id} value={p.product_id}>{p.name}</option>)}</select></label>
      <label>Status<select disabled={busy} value={status} onChange={e=>filter("status",e.target.value)}><option value="">All statuses</option>{(requested?requestStates.map(s=>[s,s]):Object.entries(savedStates)).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>
      <button type="button" className="list-clear" disabled={busy||!(product||status)} onClick={clearFilters}>Clear filters</button>
    </div>
    <div className="list-hero-seam"><Seam color="#F5F6FC" below /></div></div>
    {error?<div role="alert" className="design-alert"><p>{error}</p><button onClick={()=>setAttempt(attempt+1)}>Retry</button><a href="/login?return_to=%2Fdesigns">Sign in again</a></div>:busy?<p role="status" className="dg-empty">Loading your designs…</p>:<>
      {requested?(!requests.length?<section className="dg-empty"><h2>No matching requests</h2><p>Ask Dony to design for you from a product page.</p><a className="dg-btn" href="/catalog">Browse catalog</a></section>
        :layout==="grid"?<div className="dg-grid">{requests.map(r=><a className="dg-card dg-click" key={r.request_id} href={openRequest(r)}><div className="dg-card-media">{r.cover?.asset_id?<div className="dg-preview"><img loading="lazy" style={{width:"100%",height:"100%",objectFit:"contain"}} alt={`Latest design for ${r.name}`} src={`/api/design-requests/${r.request_id}/versions/${r.cover.version_id}/images/${r.cover.asset_id}`}/></div>:<DonyMark label={r.state==="Cancelled"?"Request cancelled":"No design yet"}/>}</div><div className="dg-card-body"><div className="dg-card-meta"><span className="dg-badge" data-state={r.state}>{r.state}</span></div><h2>{r.name}</h2><small>Submitted {when(r.created_at)}</small></div><span className="dg-open" aria-hidden="true">Open →</span></a>)}</div>
        :<div className="dg-table-wrap"><table className="dg-table"><thead><tr><th scope="col">Request</th><th scope="col">Status</th><th scope="col">Submitted</th></tr></thead><tbody>{requests.map(r=><tr key={r.request_id} className="dg-click" tabIndex={0} onClick={nav(openRequest(r))} onKeyDown={key(openRequest(r))}><td><strong>{r.name}</strong></td><td><span className="dg-badge">{r.state}</span></td><td>{when(r.created_at)}</td></tr>)}</tbody></table></div>)
      :!items.length?product||status?<section className="dg-empty"><h2>No matching saved designs</h2><p>Try a different product or status.</p><button type="button" className="dg-btn" onClick={clearFilters}>Clear filters</button></section>:<section className="dg-empty"><h2>No saved designs yet</h2><p>Pick a garment in the catalog and start your first design.</p><a className="dg-btn dg-primary" href="/catalog">Browse catalog</a></section>
      :layout==="grid"?<div className="dg-grid">{items.map(d=><article className="dg-card dg-click" key={d.design_id} tabIndex={0} onClick={nav(open(d))} onKeyDown={key(open(d))}><div className="dg-card-media"><SavedPreview design={d}/>{!d.source_design_request_id&&<span className="dg-version">v{d.current_version}</span>}</div><div className="dg-card-body"><div className="dg-card-meta"><span className="dg-badge" data-state={d.status}>{d.status}</span><span className="dg-by">{d.source_design_request_id?"Designed by Dony":"Your design"}</span></div><h2>{d.name}</h2><p>{d.configuration_json.material} · {d.configuration_json.color}{d.print_method_name?` · ${d.print_method_name}`:""}</p><small>Updated {when(d.updated_at)}</small></div><div className="dg-card-actions">{order(d)}<span className="dg-open" aria-hidden="true">Open →</span></div></article>)}</div>
      :<div className="dg-table-wrap"><table className="dg-table"><thead><tr><th scope="col">Design</th><th scope="col">Fabric · colour</th><th scope="col">Print</th><th scope="col">Version</th><th scope="col">Status</th><th scope="col">Updated</th><th scope="col"><span className="visually-hidden">Order</span></th></tr></thead><tbody>{items.map(d=><tr key={d.design_id} className="dg-click" tabIndex={0} onClick={nav(open(d))} onKeyDown={key(open(d))}><td><strong>{d.name}</strong></td><td>{d.configuration_json.material} · {d.configuration_json.color}</td><td>{d.print_method_name??"—"}</td><td>{d.source_design_request_id?"—":`v${d.current_version}`}</td><td><span className="dg-badge">{d.status}</span></td><td>{when(d.updated_at)}</td><td className="dg-row-actions">{order(d)}</td></tr>)}</tbody></table></div>}
      {/* The request list pages by 12 and takes no page size, so its footer counts in twelves. */}
      {total>0&&(requested?<TableFooter page={page} pageSize={12} total={total} onPage={go} busy={busy}/>:<TableFooter page={page} pageSize={size} total={total} onPage={go} sizes={[10,20,50]} onSize={resize} busy={busy}/>)}
    </>}
  </main>;
}

function SavedPreview({design:d}:{design:Card}){
  if(d.source_design_request_id&&d.cover_asset_id)return <div className="dg-preview"><img loading="lazy" style={{width:"100%",height:"100%",objectFit:"contain"}} alt={`Approved design for ${d.name}`} src={`/api/design-requests/${d.source_design_request_id}/versions/${d.design_version_id}/images/${d.cover_asset_id}`}/></div>;
  return <PhotoCardPreview design={d}/>;
}
function PhotoCardPreview({design:d}:{design:Card}){
  const target=useRef<HTMLDivElement>(null),[visible,setVisible]=useState(false);
  useEffect(()=>{
    if(!target.current)return;
    if(!("IntersectionObserver" in window)){setVisible(true);return;}
    const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){setVisible(true);observer.disconnect();}},{rootMargin:"200px"});
    observer.observe(target.current);return()=>observer.disconnect();
  },[]);
  const support=previewSupport(d.photos,d.configuration_json);
  return <div ref={target} className="dg-preview">{support.colour?visible?<PhotoPreview compact method={d.print_method_code} configuration={{...d.configuration_json,placements:d.placements}} artworks={d.placements.map(p=>({id:p.asset_id,url:`/api/designs/images/${p.asset_id}`}))} colour={support.colour} photos={support.photos} surface={surfaceFor(d.areas??[])} revision={d.current_version}/>:<span role="status" className="dg-skeleton"><span className="visually-hidden">Preview loads when this card is visible.</span></span>:<p className="dg-no-preview"><span aria-hidden="true">👕</span>Preview coming soon</p>}</div>;
}
// A request with no design yet: a needle and thread, not an empty box.
function DonyMark({label}:{label:string}){return <div className="dg-dony"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M12 52 50 14" stroke="#0B1030" strokeWidth="3" strokeLinecap="round"/><ellipse cx="47" cy="17" rx="2.2" ry="5" transform="rotate(45 47 17)" fill="none" stroke="#0B1030" strokeWidth="2"/><path d="M47 17c8 6 6 22-8 26S12 40 18 30" fill="none" stroke="#0000FE" strokeWidth="2" strokeDasharray="4 4"/></svg><span>{label}</span></div>;}
