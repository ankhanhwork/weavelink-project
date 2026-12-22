"use client";
import {problemText} from "../../../lib/problem";
import {confirmDialog} from "../../../../../../packages/auth/src/confirm-dialog";
import {Breadcrumbs} from "../../breadcrumbs";
import {useEffect,useRef,useState} from "react";
import {CancelRequest} from "../../cancel-request";
import {DesignSpec,OrderStepper,type DesignSpecData} from "@weavelink/auth/order-parts";
import {contactTimes,type ContactTime} from "../../../../../../packages/domain/design/request";
type FinalDesign={design_id:string;design_version_id:string;orderable:boolean;created_at:string;configuration?:DesignSpecData|null;images:{front:string;back:string|null;extras:string[]}|null;logos:string[]};
type Detail={request_id:string;product_id:string;name:string;requirements:string;requested_deadline:string|null;committed_due_at:string|null;state:string;version:number;fee_vnd:string|null;complexity:string|null;accepted_fee_version:number|null;can_cancel:boolean;contact_phone:string|null;contact_email?:string|null;preferred_contact_time:ContactTime|null;attachment_ids:string[];shared_versions:FinalDesign[]};
// Owner decision 2026-12-19: design changes are discussed by phone or Zalo, so this page only shows progress and the agreed final design.
export function RequestDetail({id,back}:{id:string;back:string}){
  const [value,setValue]=useState<Detail|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false),[attempt,setAttempt]=useState(0),[tab,setTab]=useState<"request"|"references">("request"),[shown,setShown]=useState<string|null>(null),[copied,setCopied]=useState(false);
  const cancel=useRef<{version:number;key:string}|null>(null),accept=useRef<{version:number;key:string}|null>(null);
  useEffect(()=>{const c=new AbortController();setError("");fetch(`/api/design-requests/${id}`,{signal:c.signal,cache:"no-store"}).then(async r=>{const b=await r.json();if(!r.ok)throw new Error(`${b.error.code}: ${b.error.message} · ${b.error.request_id}`);setValue(b.request);}).catch(e=>{if(!c.signal.aborted)setError(e.message);});return()=>c.abort();},[id,attempt]);
  async function cancelRequest(){if(!value||busy||!await confirmDialog("Cancel this unassigned request? No payment or refund is involved."))return;if(cancel.current?.version!==value.version)cancel.current={version:value.version,key:crypto.randomUUID()};setBusy(true);setError("");try{const r=await fetch(`/api/design-requests/${id}/cancel`,{method:"POST",headers:{"Content-Type":"application/json","Idempotency-Key":cancel.current.key},body:JSON.stringify({expected_version:value.version})}),b=await r.json();if(!r.ok)throw new Error(`${b.error.code}: ${b.error.message} · ${b.error.request_id}`);setAttempt(n=>n+1);}catch(e){setError(problemText(e,"Cancellation failed."));}finally{setBusy(false);}}
  async function acceptFee(){if(!value||busy)return;if(accept.current?.version!==value.version)accept.current={version:value.version,key:crypto.randomUUID()};setBusy(true);setError("");try{const r=await fetch(`/api/design-requests/${id}/accept-fee`,{method:"POST",headers:{"Content-Type":"application/json","Idempotency-Key":accept.current.key},body:JSON.stringify({expected_version:value.version})}),b=await r.json();if(!r.ok)throw new Error(`${b.error.code}: ${b.error.message} · ${b.error.request_id}`);setAttempt(n=>n+1);}catch(e){setError(problemText(e,"Fee acceptance failed."));}finally{setBusy(false);}}
  const when=(t:string)=>new Date(t).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",dateStyle:"short",timeStyle:"short"});
  const label=(state:string)=>state.replace(/([a-z])([A-Z])/g,"$1 $2");
  const money=(n:string)=>`${Number(n).toLocaleString("vi-VN")} ₫`;
  if(!value)return <main className="design-page dr-page"><Breadcrumbs trail={[["My designs",back],["Design request"]]}/>{error?<div role="alert" className="design-alert"><p>{error}</p><button onClick={()=>setAttempt(n=>n+1)}>Reload request</button></div>:<p role="status">Loading your request…</p>}</main>;
  // Newest first from the server: only the agreed final design is ever shown.
  const final=value.shared_versions[0];
  const files=final?[...(final.images?[{id:final.images.front,name:"Front"},...(final.images.back?[{id:final.images.back,name:"Back"}]:[])]:[]),...final.logos.map(a=>({id:a,name:"Logo / print file"})),...(final.images?.extras??[]).map(a=>({id:a,name:"Other file"}))]:[];
  const hero=files.find(f=>f.id===shown)??files[0];
  const img=(a:string)=>`/api/design-requests/${id}/versions/${final?.design_version_id}/images/${a}`;
  const feeDue=value.state==="FeeProposed"&&value.complexity==="Complex"&&value.accepted_fee_version===null;
  const next=final?final.orderable?"This is the design you agreed with Dony. You can place your order now.":"The product changed after this design was agreed, so it can no longer be ordered as is. Contact Dony for an updated version.":value.state==="Cancelled"?"This request is cancelled.":value.state==="Rejected"?"Dony could not accept this request.":feeDue?"This design has a separate fee. Accept it so Dony can start.":"Our staff will contact you on your phone or Zalo to discuss the design. The final design appears here once agreed.";
  return <main className="design-page dr-page"><Breadcrumbs trail={[["My designs",back],[value.name]]}/>
    {error&&<div role="alert" className="design-alert"><p>{error}</p><button onClick={()=>setAttempt(n=>n+1)}>Reload request</button></div>}
    <div className="dr-main">
      {!["Cancelled","Rejected"].includes(value.state)&&<OrderStepper className="order-stepper dr-stepper" steps={[["sent","Sent"],["discussing","Discussing"],["final","Final design ready"]]} current={final?3:1}/>}
      <div className={`dr-layout${final?" has-final":""}`}>
      {final&&<section className="dr-card dr-gallery-card"><span className={`dr-pill is-${(final?"approved":value.state).toLowerCase()}`}>{final?"Final design":label(value.state)}</span><div className="dr-gallery">{files.length>1&&<div className="dr-thumbs">{files.map(f=><button type="button" key={f.id} aria-label={f.name} aria-pressed={hero.id===f.id} onClick={()=>setShown(f.id)}><img src={img(f.id)} alt="" onError={e=>e.currentTarget.parentElement!.classList.add("is-file")}/></button>)}</div>}
          {hero&&<p className="dr-caption"><span>{hero.name}</span><span>{files.indexOf(hero)+1} / {files.length}</span></p>}<div className="dr-preview">{hero?<a key={hero.id} href={img(hero.id)} target="_blank" rel="noreferrer"><img key={hero.id} src={img(hero.id)} alt={hero.name} onError={e=>e.currentTarget.parentElement!.classList.add("is-file")}/></a>:<p><small>Dony uploads it here once you have agreed it together.</small></p>}</div></div></section>}
      <section className="dr-card dr-summary">
          {!final&&<span className={`dr-pill is-${(final?"approved":value.state).toLowerCase()}`}>{final?"Final design":label(value.state)}</span>}
          <h1>{value.name}</h1>
          <p className="dr-meta dr-code"><span>Request code:</span> <b>{`YC-${value.request_id.slice(0,8).toUpperCase()}`}</b><button type="button" className="dr-copy" onClick={()=>void navigator.clipboard.writeText(`YC-${value.request_id.slice(0,8).toUpperCase()}`).then(()=>{setCopied(true);setTimeout(()=>setCopied(false),1500);})}>{copied?"Copied":"Copy"}</button></p>
          {final&&<p className="dr-file">{hero&&<span>{hero.name}</span>}<small>Uploaded {when(final.created_at)}</small></p>}
          <div className="dr-spec" style={{"--swatch":final?.configuration?.color?.replace(/\s/g,"").toLowerCase()} as React.CSSProperties}><DesignSpec spec={final?.configuration}/></div>
          <p className="dr-info">{next}</p>
          {!final&&value.contact_phone&&<p className="dr-meta">Contact number: <b>{value.contact_phone}</b></p>}
          {!final&&value.contact_email&&<p className="dr-meta">Contact email: <b>{value.contact_email}</b></p>}
          {!final&&value.preferred_contact_time&&<p className="dr-meta">Best time to contact you: <b>{contactTimes[value.preferred_contact_time]}</b></p>}
          {feeDue&&value.fee_vnd!==null&&<><p className="dr-meta">Design fee: <b>{money(value.fee_vnd)}</b></p><div className="dr-actions dr-left"><button className="dr-btn dr-primary" disabled={busy} onClick={acceptFee}>{busy?"Accepting…":"Accept this fee"}</button>{value.can_cancel&&<button className="dr-btn dr-danger" disabled={busy} onClick={cancelRequest}>Cancel request</button>}</div></>}
          {final?.orderable&&<a className="dr-btn dr-primary" href={`/orders/new?design_id=${final.design_id}`}><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.7 12h11l2.3-8H6"/></svg>Place order from this design</a>}
          <CancelRequest requestId={id}/>
      </section>
      <section className="dr-card dr-tabs-card">
        <nav className="dr-tabs" role="tablist">{([["request","Request details"],["references","Original references"]] as const).map(([k,l])=><button key={k} type="button" role="tab" aria-selected={tab===k} onClick={()=>setTab(k)}>{l}</button>)}</nav>
        {tab==="references"&&(value.attachment_ids.length?<><div className="dr-refs">{value.attachment_ids.map((a,i)=><a key={a} href={`/api/designs/images/${a}`} target="_blank" rel="noreferrer"><img src={`/api/designs/images/${a}`} alt={`Original reference ${i+1}`}/></a>)}</div><p className="dr-empty">Your original references stay separate from design versions.</p></>:<p className="dr-empty">No reference images were attached.</p>)}
        {tab==="request"&&<div className="dr-request"><h3>Original requirements</h3><p className="design-request-text">{value.requirements}</p>
          <dl><div><dt>Status</dt><dd><span className={`dr-pill is-${value.state.toLowerCase()}`}>{label(value.state)}</span></dd></div><div><dt>Requested deadline</dt><dd>{value.requested_deadline??"Not requested"}</dd></div><div><dt>Committed delivery</dt><dd>{value.committed_due_at?when(value.committed_due_at):"Not set yet"}</dd></div><div><dt>Design fee</dt><dd>{value.fee_vnd===null?"Not assessed yet":money(value.fee_vnd)}</dd></div></dl>
          <p className="dr-hint">No standalone payment is required. An accepted Complex fee is collected only with your first eligible production order.</p>
          <div className="dr-actions dr-left">{value.can_cancel&&!feeDue&&<button className="dr-btn dr-danger" disabled={busy} onClick={cancelRequest}>{busy?"Cancelling…":"Cancel request"}</button>}<a className="dr-btn" href={`/design-requests/new?product_id=${value.product_id}`}>Request new service</a></div></div>}
      </section>
      </div>
    </div>
  </main>;
}
