"use client";
import {problemText} from "../../../lib/problem";
import {DateField} from "./date-field";
import {CheckoutHeader,QuotePrices,vnd} from "../checkout";
import {useEffect,useRef,useState,type ReactNode} from "react";
import {leaveTo} from "@weavelink/auth/unsaved-guard";
import {earliestNeededBy} from "../../../../../../packages/domain/production/batch";
import {BATCH_POLICY_VERSION,batchPolicySections,type PolicyRules} from "../../../../../../packages/domain/production/batch-policy";

// MFG-10 v5.1 (S30/S31): order alone, or join a batch at a price between the two tiers. Joining is a free
// registration; the contract and deposit follow after the batch closes. Joining needs the Batch policy accepted.
type Option={target:number;batch_id:string|null;ready:number;reserved:number;closes_on:string;estimated_delivery:string;batch_subtotal_vnd:number};
type Mode="none"|"alone"|"new"|"join";
type Batch={eligible:boolean;quantity?:number;alone_subtotal_vnd?:number;policy?:PolicyRules;options:Option[]};
const day=(d:string)=>new Date(`${d}T00:00:00`).toLocaleDateString("en-GB");

export function ProductionChoice({quoteId}:{quoteId:string}){
 const[q,setQ]=useState<QuotePrices|null>(null),[batch,setBatch]=useState<Batch|null>(null),[neededBy,setNeededBy]=useState(""),[mode,setMode]=useState<Mode>("none"),[missing,setMissing]=useState(false),[pick,setPick]=useState(""),[agreed,setAgreed]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const policy=useRef<HTMLDialogElement>(null),body=useRef<HTMLDivElement>(null),[read,setRead]=useState(false);
 // Accept unlocks only once the Customer has scrolled to the end of the policy.
 const checkRead=()=>{const e=body.current;if(e&&e.clientHeight>0&&e.scrollTop+e.clientHeight>=e.scrollHeight-8)setRead(true);};
 const openPolicy=()=>{policy.current?.showModal();checkRead();};
 const [dated,setDated]=useState<{date:string;options:Option[]}|null>(null),[from,setFrom]=useState(""),[to,setTo]=useState("");
 const keep=()=>{const j=new URLSearchParams(window.location.search).get("journey_id");return j&&/^[a-f0-9-]{36}$/i.test(j)?`&journey_id=${j}`:"";};
 const load=async(query:string,signal:AbortSignal)=>{const r=await fetch(`/api/orders/quote/${quoteId}${query}`,{cache:"no-store",signal}),b=await r.json();if(!r.ok)throw Error(b.error?.message??"Could not load the quote.");return b as {quote:QuotePrices;batch:Batch};};
 const fail=(e:Error)=>{if(e.name!=="AbortError")setError(e.message);};
 // Every open batch loads without a date; the date is checked only for the batch the Customer picks.
 useEffect(()=>{const ctl=new AbortController();
  load("",ctl.signal).then(b=>{setNeededBy(String((b.quote as {request_json?:{needed_by?:string}}).request_json?.needed_by??""));setQ(b.quote);setBatch(b.batch);if(!b.batch?.eligible)leaveTo(`/orders/summary?quote_id=${quoteId}${keep()}`);}).catch(fail);
  return()=>ctl.abort();},[quoteId]);
 useEffect(()=>{if(!neededBy)return;const ctl=new AbortController();
  load(`?needed_by=${neededBy}`,ctl.signal).then(b=>setDated({date:neededBy,options:b.batch.options})).catch(fail);
  return()=>ctl.abort();},[quoteId,neededBy]);
 // Single orders are delivered 7 days after the deposit; a sample adds the time to make and approve it first.
 const earliest=earliestNeededBy((q as {sample_choice?:string}|null)?.sample_choice!=="Skipped"),tooSoon=!!neededBy&&neededBy<earliest;
 const key=(o:Option)=>`${o.target}:${o.batch_id??"new"}`,options=batch?.options??[];
 const fresh=options.filter(o=>!o.batch_id),open=options.filter(o=>o.batch_id);
 const listed=open.filter(o=>(!neededBy||o.estimated_delivery<=neededBy)&&(!from||o.closes_on>=from)&&(!to||o.closes_on<=to)).sort((a,b)=>a.closes_on.localeCompare(b.closes_on)||a.target-b.target);
 const picked=mode!=="new"&&mode!=="join"?undefined:(mode==="new"?fresh:listed).find(o=>key(o)===pick);
 const checking=!!picked&&!!neededBy&&!error&&dated?.date!==neededBy;
 const chosen=!tooSoon&&picked&&dated&&dated.date===neededBy?dated.options.find(o=>key(o)===pick):undefined,shown=chosen??picked;
 const extras=q?Number(q.shipping_vnd)+Number(q.tax_vnd)+Number(q.design_fee_vnd)+Number(q.sample_fee_vnd):0;
 async function save(){setBusy(true);setError("");try{
  const body=chosen?{choice:"batch",target:chosen.target,batch_id:chosen.batch_id,needed_by:neededBy,policy_version:BATCH_POLICY_VERSION}:{choice:"alone",needed_by:neededBy};
  const r=await fetch(`/api/orders/quote/${quoteId}/production-choice`,{method:"POST",headers:{"content-type":"application/json","Idempotency-Key":crypto.randomUUID()},body:JSON.stringify(body)}),b=await r.json();
  if(!r.ok)throw Error(b.error?.message??"Could not save your choice.");leaveTo(`/orders/summary?quote_id=${b.quote_id}${keep()}`);
 }catch(e){setError(problemText(e,"Could not save your choice."));}finally{setBusy(false);}}
 const alone=q?Number(q.total_vnd):0;
 // The needed-by date comes first: choosing without it turns the field red.
 const needDate=()=>{setMissing(true);document.getElementById("needed_by")?.focus();};
 const select=(m:Mode,next="")=>{setMode(m);setError("");setPick(next);setAgreed(false);setRead(false);if(body.current)body.current.scrollTop=0;};
 // Pressing the chosen card again clears it.
 const toggle=(m:"alone"|"new")=>{if(mode===m)select("none");else if(m==="alone"&&!neededBy)needDate();else{if(!neededBy)needDate();select(m,m==="new"&&neededBy&&fresh.length?key(fresh[0]):"");}};
 const toggleTarget=(k:string)=>{if(!neededBy)needDate();else select("new",pick===k?"":k);};
 const toggleBatch=(k:string)=>{if(mode==="join"&&pick===k)select("none");else if(!neededBy)needDate();else select("join",k);};
 const price=(o:Option)=>vnd(Number(o.batch_subtotal_vnd)+extras);
 const saving=(o:Option)=>{const n=Number(batch?.alone_subtotal_vnd)-o.batch_subtotal_vnd;return n>0&&<em className="bp-save"><span>You save</span> {vnd(n)}</em>;};
 const name=shown?(shown.batch_id?`Join Batch ${shown.target}`:`Start a new Batch ${shown.target}`):mode==="new"?"Start a new batch":mode==="join"?"Join an opening batch":mode==="alone"?"Order alone":"Choose an option";
 const head=(m:"alone"|"new"|"join",no:number,title:string,meta:ReactNode,price?:string)=><label className={`bp-card bp-head${mode===m?" is-picked":""}`}><input type="radio" name="choice" checked={mode===m} onChange={()=>{}} onClick={()=>{if(m!=="join")toggle(m);else if(mode==="join")select("none");else{if(!neededBy)needDate();select("join");}}}/><span className="bp-num" aria-hidden="true">{no}</span><span className="bp-head-text"><span className="bp-name">{title}</span><span className="bp-meta">{meta}</span></span>{price&&<span className="bp-price">{price}</span>}</label>;
 const dates=(o:Option)=><><span className="bp-meta"><span>Closing date</span> · {day(o.closes_on)}</span><span className="bp-meta"><span>Estimated delivery</span> · {day(o.estimated_delivery)}</span></>;
 return <main className="orders-page order-create checkout order-choice">
  <CheckoutHeader title="Quotation">Order alone or join a batch</CheckoutHeader>
  {error&&<p role="alert" className="order-alert">{error}</p>}
  {!q||!batch?<p className="order-muted">Loading…</p>:<div className="order-create-grid"><div className="order-create-fields">
   <p className="order-choice-note">Save by sharing a production run with orders using the same garment, fabric and colour. Your print stays unique. Joining is free. You sign and pay the deposit after the batch closes. Until then, delivery dates are estimates.</p>
   <section className="order-card order-panel bp-date"><label htmlFor="needed_by"><strong>Needed by</strong></label>
    <DateField id="needed_by" value={neededBy} min={earliest} invalid={tooSoon||(missing&&!neededBy)} onBlur={()=>setMissing(true)} onChange={v=>{setError("");setNeededBy(v);}}/>
    {missing&&!neededBy&&<p className="bp-warn" role="alert">Enter the date you need the garments first.</p>}
    {tooSoon&&<p className="bp-warn" role="alert"><span>The earliest date you can choose is</span> {day(earliest)}. <a href="/contact">Need it sooner? Contact Dony directly.</a></p>}</section>
   {head("alone",1,"Order alone",<><span>Production starts right after your deposit.</span> <span>Estimated delivery</span> · {day(earliest)}</>,vnd(alone))}
   {head("new",2,"Start a new batch","Open your own batch for others to join.")}
   {mode==="new"&&<div className="bp-step">
    <div className="bp-options" role="radiogroup" aria-label="Batch target">{fresh.map(o=>{const d=(dated?.date===neededBy&&dated.options.find(d=>key(d)===key(o)))||o;return <label key={key(o)} className={`bp-card${pick===key(o)?" is-picked":""}${neededBy?"":" is-waiting"}`}><input type="radio" name="target" aria-disabled={!neededBy} checked={pick===key(o)} onChange={()=>{}} onClick={()=>toggleTarget(key(o))}/>
     <span className="bp-name">{`Batch ${o.target}`}</span><span className="bp-price">{price(o)}</span>{saving(o)}
     {neededBy?dates(d):<><span className="bp-meta"><span>Closing date</span> · —</span><span className="bp-meta"><span>Estimated delivery</span> · —</span></>}</label>;})}</div>
    {picked&&!!neededBy&&!checking&&!chosen&&!error&&<p className="order-muted">A new batch cannot deliver by this date. Choose a later date.</p>}
   </div>}
   {head("join",3,"Join an opening batch","Sorted by the nearest closing date.")}
   <div className="bp-step">
    <section className="order-card order-panel bp-date bp-filter" aria-label="Find a batch">
     <label htmlFor="closes_from">Closes from</label><DateField id="closes_from" value={from} onChange={setFrom}/>
     <label htmlFor="closes_to">to</label><DateField id="closes_to" value={to} min={from||undefined} onChange={setTo}/></section>
    {!!listed.length&&<div className="bp-row bp-row-head" aria-hidden="true"><span>Batch</span><span>Price</span><span>You save</span><span>Joined</span><span>Closes</span><span>Delivery</span></div>}
    <div className="bp-options bp-list" role="radiogroup" aria-label="Open batches">{listed.map(o=><label key={key(o)} className={`bp-card bp-row${mode==="join"&&pick===key(o)?" is-picked":""}`}><input type="radio" name="batch" checked={mode==="join"&&pick===key(o)} onChange={()=>{}} onClick={()=>toggleBatch(key(o))}/>
     <span className="bp-name">{`Batch ${o.target}`}</span>
     <span><small>Price</small><b>{price(o)}</b></span>
     <span className="bp-off"><small>You save</small>{vnd(Math.max(0,Number(batch.alone_subtotal_vnd)-o.batch_subtotal_vnd))}</span>
     <span><small>Joined</small><b>{o.ready+o.reserved}/{o.target}</b>{o.reserved>0&&<em className="bp-waiting">{`${o.reserved} awaiting sample`}</em>}</span>
     <span><small>Closes</small>{day(o.closes_on)}</span>
     <span><small>Delivery</small>{day(o.estimated_delivery)}</span></label>)}</div>
    {!!listed.length&&<p className="order-muted">Joined: garments registered so far out of the batch target. Those awaiting sample approval are not ready to sew yet.</p>}
    {!listed.length&&<p className="order-muted">{open.length?"No batch matches these dates.":"No open batch right now. Start a new batch or order alone."}</p>}
   </div>
   {checking&&<p role="status">Checking availability…</p>}
   {batch.policy&&<dialog ref={policy} className="bp-dialog" aria-labelledby="bp-policy-title"><h2 id="bp-policy-title">Batch policy</h2>
    <p className="bp-updated"><span>Last updated</span>: {day(BATCH_POLICY_VERSION.slice(6,16))}</p>
    <div ref={body} onScroll={checkRead} className={`bp-policy-body${read?" is-read":""}`} tabIndex={0}>{batchPolicySections(batch.policy).map(s=><section key={s.title}><h3>{s.title}</h3><ul>{s.items.map(t=><li key={t}>{t}</li>)}</ul></section>)}</div>
    {!read&&<p className="bp-updated">Scroll to the end to accept.</p>}
    <div className="bp-dialog-actions"><button type="button" className="bp-decline" onClick={()=>{setAgreed(false);policy.current?.close();}}>Decline</button><button type="button" className="bp-accept" disabled={!read} onClick={()=>{setAgreed(true);policy.current?.close();}}>Accept</button></div></dialog>}
  </div><aside className="order-card quote-summary checkout-price">
   <QuotePrices quote={q} quantity={batch.quantity??0} subtotal={shown?Number(shown.batch_subtotal_vnd):undefined} total={shown?Number(shown.batch_subtotal_vnd)+extras:undefined}/>
   <div className="bp-side-head"><p className="bp-side-name">{name}</p>{chosen&&agreed&&<p className="bp-accepted">✓ <span>Policy accepted</span> · <button type="button" onClick={openPolicy}>View</button></p>}</div>
   <button type="button" className="order-primary" disabled={busy||!neededBy||tooSoon||mode==="none"||(mode!=="alone"&&!chosen)} onClick={mode!=="alone"&&!agreed?openPolicy:save}>{busy?"Saving…":chosen&&!agreed?"Read the Batch policy":mode==="new"?"Start batch and continue":mode==="join"?"Join batch and continue":"Continue"}</button>
   {!neededBy?<p className="order-muted">Enter the date you need the garments to continue.</p>:mode==="none"?<p className="order-muted">Choose an option to continue.</p>:mode!=="alone"&&!chosen&&<p className="order-muted">Choose a batch to continue.</p>}{chosen&&!agreed&&<p className="order-muted">Accept the Batch policy to continue.</p>}</aside></div>}
 </main>;
}
