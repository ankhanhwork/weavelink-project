"use client";
import {confirmDialog} from "../../../../../../packages/auth/src/confirm-dialog";
import { useViewMode, ViewSwitch } from "../../view-switch";
import { useGlidingInk } from "../../ink-tabs";
import { RowMenu, TableFooter } from "../../table-kit";
import {useEffect,useRef,useState} from "react";
import { StatusBadge } from "../../staff-status-badge";

// S43: versioned templates and generated contracts in one routed screen (?tab=templates|contracts).
// Sales get the same screen read-only: Active templates and their assigned orders' contracts, no create/publish/archive.
type Template={template_id:string;name:string;status:string;language:"vi"|"en";latest_version:number;active_version:number|null;version:number;updated_at:string;published_at:string|null;archived_at:string|null;used_by:number};
type Contract={contract_id:string;version:number;status:string;generated_at:string;template_name:string|null;template_version:number|null;order_id:string;order_number:string;buyer_legal_name:string};
type Board={templates:Template[];contracts:Contract[];counts:{templates:number;contracts:number};page:number};
const day=(t:string|null)=>t?new Date(t).toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}):"—";
const pill=(s:string)=><StatusBadge status={s}/>;
const lang=(l:string)=>l==="en"?"English":"Tiếng Việt";

export function ContractsBoard({initialTab,sales=false}:{initialTab:"templates"|"contracts";sales?:boolean}){
 const base=sales?"/consultant/contracts":"/admin/contracts",manage=!sales,viewHref=(id:string)=>`${base}/templates/${id}${manage?"/edit":""}`,newTemplate=manage&&<> <a href="/admin/contracts/templates/new">Create a template</a>.</>;
 const[tab,setTab]=useState(initialTab),[status,setStatus]=useState(""),[q,setQ]=useState(""),[page,setPage]=useState(1),[data,setData]=useState<Board|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false),[refresh,setRefresh]=useState(0);
 const tabsRef=useRef<HTMLDivElement>(null);useGlidingInk(tabsRef,[tab,data?.counts]);
 const [loadError,setLoadError]=useState("");
 useEffect(()=>{const c=new AbortController(),p=new URLSearchParams({page:String(page),...(status?{status}:{}),...(q.trim()?{q:q.trim()}:{}),...(sales?{scope:"sales"}:{})});setLoadError("");
  fetch(`/api/admin/contracts?${p}`,{cache:"no-store",signal:c.signal}).then(async r=>{
   const b=await r.json();
   if(c.signal.aborted)return;
   if(!r.ok){setLoadError(b.error?.message||"Contracts are temporarily unavailable.");return;}
   setData(b);
  }).catch(()=>{if(!c.signal.aborted)setLoadError("Contracts are temporarily unavailable.");});return()=>c.abort();},[status,q,page,refresh,sales]);
 function switchTab(next:"templates"|"contracts"){setTab(next);setStatus("");setPage(1);history.replaceState(null,"",`${base}?tab=${next}`);}
 async function act(action:"publish"|"archive",t:Template){
  if(action==="archive"&&!await confirmDialog(`Archive "${t.name}"? It can no longer be used for new contracts; existing contracts keep their version.`))return;
  setBusy(true);setError("");try{const r=await fetch("/api/admin/contracts/templates",{method:"POST",headers:{"content-type":"application/json","Idempotency-Key":crypto.randomUUID()},body:JSON.stringify({action,template_id:t.template_id,expected_version:t.version})}),b=await r.json();if(!r.ok)throw Error(`${b.error.code}: ${b.error.message}`);setRefresh(x=>x+1);}
  catch(e){setError(e instanceof Error?e.message:"Template action failed.");setRefresh(x=>x+1);}finally{setBusy(false);}}
 const [mode,setMode]=useViewMode("staff-contract-templates","table");
 const statuses=tab==="templates"?(manage?["Draft","Active","Archived"]:["Active"]):["Ready","Signed","Superseded","Voided"];
 return <>
  <div className="staff-order-head"><div><h1>Contracts</h1><p>{manage?"Manage contract templates and generated contracts. Published template versions and signed contracts cannot be edited.":"View active contract templates and the contracts of your assigned orders. Only Sales Admin can create or edit templates."}</p></div>{manage&&<a className="staff-planning-primary staff-contract-create" href="/admin/contracts/templates/new">+ Create template</a>}</div>
  <div ref={tabsRef} className="staff-contract-tabs" role="tablist">{(["templates","contracts"] as const).map(t=><button key={t} role="tab" aria-selected={tab===t} onClick={()=>switchTab(t)}>{t==="templates"?"Templates":"Contracts"} <span>{data?.counts[t]??"…"}</span></button>)}</div>
  <div className="staff-contract-filters tb-toolbar"><label className="tb-search"><span className="tb-label">Search</span><input type="search" placeholder={tab==="templates"?"Search template name":"Search order number or contract ID"} value={q} onChange={e=>{setQ(e.target.value);setPage(1);}}/></label>
   <label className="tb-chip tb-ico-flag"><span className="tb-label">Status</span><select value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}><option value="">All statuses</option>{statuses.map(s=><option key={s} value={s}>{s}</option>)}</select></label><button type="button" className="filter-clear" disabled={!q&&!status} onClick={()=>{setQ("");setStatus("");setPage(1);}}>Clear filters</button>{tab==="templates"&&<ViewSwitch value={mode} onChange={setMode}/>}</div>
  {error&&<p role="alert" className="staff-order-alert">{error}</p>}
  {loadError&&<div role="alert" className="staff-order-alert"><span>{loadError}</span> <button type="button" className="staff-order-outline" onClick={()=>setRefresh(x=>x+1)}>Retry</button></div>}
  {loadError?null:!data?<p role="status">Loading contracts…</p>:tab==="templates"&&mode==="table"?(data.templates.length?<div className="data-table-wrap"><table className="data-table" data-cards><thead><tr><th scope="col">Template</th><th scope="col">Language</th><th scope="col">Status</th><th scope="col">Version</th><th scope="col">Used by</th><th scope="col">Updated</th><th scope="col"><span className="visually-hidden">Actions</span></th></tr></thead><tbody>{data.templates.map(t=><tr key={t.template_id}><td><a className="data-table-key" href={viewHref(t.template_id)}>{t.name}</a></td><td>{lang(t.language)}</td><td>{pill(t.status)}</td><td>v{t.latest_version}{t.active_version&&t.active_version!==t.latest_version?` · active v${t.active_version}`:""}</td><td>{t.used_by?`Used by ${t.used_by} contract${t.used_by>1?"s":""}`:"Not used yet"}</td><td>{t.status==="Archived"?`Archived ${day(t.archived_at)}`:t.published_at?`Published ${day(t.published_at)}`:`Updated ${day(t.updated_at)}`}</td><td className="data-table-menu"><RowMenu>{manage&&t.status!=="Archived"&&t.active_version!==t.latest_version&&<button className="staff-planning-primary" disabled={busy} onClick={()=>act("publish",t)}>Publish</button>}<a href={viewHref(t.template_id)}>{t.status==="Archived"||!manage?"View":"Edit"}</a>{manage&&t.status!=="Archived"&&<button className="staff-order-outline" disabled={busy} onClick={()=>act("archive",t)}>Archive</button>}</RowMenu></td></tr>)}</tbody></table></div>:<section className="staff-order-card"><p role="status">No contract templates match.{newTemplate}</p></section>):tab==="templates"?<div className="staff-contract-cards">
   {data.templates.map(t=><article key={t.template_id} className="staff-order-card staff-contract-card">
    <div className="staff-contract-thumb" aria-hidden="true"><b>{t.name}</b><i/><i/><i/>{pill(t.status)}</div>
    <h2>{t.name}</h2><p className="staff-order-muted">{lang(t.language)}<br/>{t.used_by?`Used by ${t.used_by} contract${t.used_by>1?"s":""}`:"Not used yet"}<br/>{t.status==="Archived"?`Archived ${day(t.archived_at)}`:t.published_at?`Published ${day(t.published_at)}`:`Updated ${day(t.updated_at)}`}</p>
    <div className="staff-contract-card-actions"><span>v{t.latest_version}{t.active_version&&t.active_version!==t.latest_version?` · active v${t.active_version}`:""}</span>
     {manage&&t.status!=="Archived"&&t.active_version!==t.latest_version&&<button className="staff-planning-primary" disabled={busy} onClick={()=>act("publish",t)}>Publish</button>}
     <a className="staff-order-outline" href={viewHref(t.template_id)}>{t.status==="Archived"||!manage?"View":"Edit"}</a>
     {manage&&t.status!=="Archived"&&<button className="staff-order-outline" disabled={busy} onClick={()=>act("archive",t)}>Archive</button>}</div>
   </article>)}
   {!data.templates.length&&<section className="staff-order-card"><p role="status">No contract templates match.{newTemplate}</p></section>}
  </div>:<section className="staff-order-card"><div className="staff-contract-head"><h2>Contracts</h2><small>Ready → Signed · replacing an unsigned version supersedes it</small></div>
   <div className="staff-planning-table"><table data-cards><thead><tr>{["Contract","Order","Customer","Version","Template","Status",""].map(h=><th key={h} scope="col">{h}</th>)}</tr></thead><tbody>
    {data.contracts.map(c=><tr key={c.contract_id}><td>{c.contract_id.slice(0,8)}</td><td>{manage?<a href={`/admin/orders/${c.order_id}`}>{c.order_number}</a>:c.order_number}</td><td>{c.buyer_legal_name}</td><td>v{c.version}</td><td>{c.template_name?`${c.template_name} · v${c.template_version}`:c.template_version?`Template v${c.template_version}`:"Original fixed template"}</td><td>{pill(c.status)}</td><td className="data-table-menu">{manage&&<RowMenu><a href={`/admin/contracts/${c.contract_id}`}>Open contract</a><a href={`/admin/orders/${c.order_id}`}>Open order</a></RowMenu>}</td></tr>)}
    {!data.contracts.length&&<tr><td colSpan={7}>No contracts match.</td></tr>}</tbody></table></div>
   <TableFooter page={page} pageSize={20} total={data.counts.contracts} onPage={setPage}/></section>}
 </>;
}
