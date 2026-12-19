"use client";
import {Breadcrumbs} from "../../breadcrumbs";
import {useEffect,useState} from "react";
import {UnsavedGuard,leaveTo} from "@weavelink/auth/unsaved-guard";
import {flexibleIncentiveVnd,POLICY_VERSION} from "../../../../../../packages/domain/production/planning";
type Quote={quote_id:string;request_json:Record<string,any>;merchandise_subtotal_vnd:number;shipping_vnd:number;tax_vnd:number;design_fee_vnd:number;sample_fee_vnd:number;total_vnd:number;expires_at:string;merge_opt_in:boolean};
type Offer={eligible:boolean;policy_version:string;incentive_vnd:number;quantity:number};
const vnd=(n:unknown)=>`${Number(n??0).toLocaleString("vi-VN")} VND`;

export function ProductionChoice({quoteId}:{quoteId:string}){
 const[q,setQ]=useState<Quote|null>(null),[offer,setOffer]=useState<Offer|null>(null),[pick,setPick]=useState<"Standard"|"Flexible"|null>(null),[agree,setAgree]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 // S32 #7: reading the terms and coming back keeps the on-screen choice and tick (this tab only); consent is still recorded only by Save.
 const draftKey=`weavelink:merge-choice:${quoteId}`;
 // QA #17/#18: the checkout journey reference travels with every link out of this page (create order, terms, summary).
 const keep=()=>{const j=new URLSearchParams(window.location.search).get("journey_id");return j&&/^[a-f0-9-]{36}$/i.test(j)?`&journey_id=${j}`:"";};
 useEffect(()=>{try{const d=JSON.parse(sessionStorage.getItem(draftKey)??"null");if(d?.pick==="Standard"||d?.pick==="Flexible")setPick(d.pick);if(d?.agree===true)setAgree(true);}catch{}},[draftKey]);
 useEffect(()=>{try{if(pick||agree)sessionStorage.setItem(draftKey,JSON.stringify({pick,agree}));}catch{}},[draftKey,pick,agree]);
 useEffect(()=>{fetch(`/api/orders/quote/${quoteId}`,{cache:"no-store"}).then(async r=>{const b=await r.json();if(!r.ok)throw Error(`${b.error.code}: ${b.error.message}`);setQ(b.quote);setOffer(b.flexible_offer);}).catch(e=>setError(e.message));},[quoteId]);
 async function save(flexible:boolean){setBusy(true);setError("");try{const r=await fetch(`/api/orders/quote/${quoteId}/production-choice`,{method:"POST",headers:{"content-type":"application/json","Idempotency-Key":crypto.randomUUID()},body:JSON.stringify(flexible?{merge_opt_in:true,accepted_policy_version:POLICY_VERSION}:{merge_opt_in:false})}),b=await r.json();if(!r.ok)throw Error(b.error?.message??"Could not save your production choice.");leaveTo(`/orders/summary?quote_id=${b.quote_id}${keep()}`);}catch(e){setError(e instanceof Error?e.message:"Could not save your production choice.");}finally{setBusy(false);}}
 if(!q||!offer)return <main className="order-create"><p role={error?"alert":"status"}>{error||"Loading production options…"}</p><a href="/orders">My orders</a></main>;
 const sub=Number(q.merchandise_subtotal_vnd),base=sub+Number(q.shipping_vnd)+Number(q.tax_vnd)+Number(q.design_fee_vnd)+Number(q.sample_fee_vnd),discount=offer.eligible?flexibleIncentiveVnd(sub):0;
 const rows=(flexible:boolean)=><dl className="order-money"><div><dt>Merchandise subtotal</dt><dd>{vnd(sub)}</dd></div>{flexible&&<div className="is-discount"><dt>Flexible discount (5%, max 250,000)</dt><dd>− {vnd(discount)}</dd></div>}<div><dt>Design fee</dt><dd>{vnd(q.design_fee_vnd)}</dd></div>{Number(q.sample_fee_vnd)>0&&<div><dt>Sample fee</dt><dd>{vnd(q.sample_fee_vnd)}</dd></div>}<div><dt>Shipping</dt><dd>{vnd(q.shipping_vnd)}</dd></div><div><dt>Tax (demo)</dt><dd>{vnd(q.tax_vnd)}</dd></div><div className="is-total"><dt>Total</dt><dd>{vnd(flexible?base-discount:base)}</dd></div></dl>;
 const terms=`/orders/merge/terms?design_id=${q.request_json.design_id}&quote_id=${quoteId}${keep()}`;
 return <main className="order-detail order-choice"><UnsavedGuard dirty={!!pick&&!busy}/>
  <Breadcrumbs trail={[["My orders","/orders"],["Create order",`/orders/new?design_id=${q.request_json.design_id}&quote_id=${quoteId}${keep()}`],["Choose production option"]]}/>
  <div className="order-detail-head"><span/><h1>Choose production option</h1><p>Select how your order will be produced. All options require Dony admin approval before production starts.</p></div>
  {error&&<p role="alert" className="order-alert">{error}</p>}
  <div className="order-detail-layout">
   <div className="order-detail-main">
    <div className="order-choice-options" role="radiogroup" aria-label="Production option">
     <section className={`order-card order-panel order-choice-card${pick==="Standard"?" is-picked":""}`}>
      <label className="order-choice-title"><input type="radio" name="production" checked={pick==="Standard"} onChange={()=>setPick("Standard")}/><span><b>Standard production</b><small>7 calendar days from your verified deposit</small></span></label>
      <p className="order-choice-note">Production follows your verified deposit with no extra waiting time and no discount.</p>
      {rows(false)}
      <button className="order-outline" disabled={busy||pick!=="Standard"} onClick={()=>save(false)}>Choose standard production</button>
     </section>
     <section className={`order-card order-panel order-choice-card${pick==="Flexible"?" is-picked":""}`}>
      <label className="order-choice-title"><input type="radio" name="production" checked={pick==="Flexible"} disabled={!offer.eligible} onChange={()=>setPick("Flexible")}/><span><b>Flexible production <em className="order-pill">Demo policy {offer.policy_version}</em></b><small>7 working days waiting, then 8–14 working days production</small></span></label>
      <p className="order-choice-note">{offer.eligible?"Wait up to 7 working days to share sewing with a compatible run, then production takes 8–14 working days. Maximum: readiness working day 21.":"Flexible production is not available for this product, quantity or saved capacity."}</p>
      {offer.eligible&&rows(true)}
      <button className="order-primary" disabled={busy||!offer.eligible||pick!=="Flexible"||!agree} onClick={()=>save(true)}>Save flexible choice</button>
     </section>
    </div>
    {offer.eligible&&<label className="order-card order-panel order-choice-consent"><input type="checkbox" checked={agree} onChange={e=>setAgree(e.target.checked)}/><span>I have read and agree to the flexible production demo policy {offer.policy_version}.<small>You must accept the terms to save the flexible production choice. Opening the terms does not record consent.</small></span></label>}
   </div>
   <aside className="order-detail-side">
    <section className="order-card order-panel order-choice-info">
     <h2>Readiness requirements</h2><p className="order-muted">Readiness means current design and sample approval, a signed contract and a verified deposit. We count Monday to Friday; the readiness date is day 1, and weekend readiness rolls to the next Monday. Shipping is separate.</p>
     <h2>Admin approval</h2><p className="order-muted">Every production plan needs Dony admin approval before it starts. After the 7-working-day wait, an admin reviews individual production; nothing starts automatically.</p>
     <h2>Important notes</h2><ul className="order-muted"><li>This is a classroom demo policy.</li><li>Flexible times are working days (Mon–Fri).</li><li>There is no guarantee of matching with other orders.</li><li>Only the same garment type and material share sewing; artwork may differ.</li><li>Discount: 5% of merchandise, capped at 250,000 VND, kept even if your order runs alone.</li></ul>
     <h2>View full terms</h2><p className="order-muted">Read the complete flexible production policy.</p><a href={terms}>View terms →</a>
    </section>
   </aside>
  </div>
 </main>;
}
