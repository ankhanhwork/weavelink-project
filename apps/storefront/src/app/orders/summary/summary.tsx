"use client";
import {problemText} from "../../../lib/problem";
import {Problem} from "../../problem";
import {CheckoutHeader,QuotePrices} from "../checkout";
import {Countdown} from "./countdown";
import { DesignFiles, DesignSpec, type DesignSpecData } from "@weavelink/auth/order-parts";
import {useEffect,useRef,useState} from "react";
import {buyerLabel,sizesLabel} from "../../../lib/order-format";
import {citizenIdOk,cleanCitizenId,fullAddress} from "../../../../../../packages/domain/orders/buyer-input";
type Quote=QuotePrices&{design_spec?:DesignSpecData|null;quote_id:string;design_version_id:string;mockup?:{front:string|null;back:string|null;request_id:string};request_json:Record<string,any>;order_id?:string;quote_purpose?:string;merge_opt_in?:boolean;merge_policy_version?:string|null};
export function QuoteSummary({quoteId}:{quoteId:string}){
  const [q,setQ]=useState<Quote|null>(null),[account,setAccount]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false),[citizenId,setCitizenId]=useState(""),[idError,setIdError]=useState(""),[placed,setPlaced]=useState<{order_id:string;order_number:string}|null>(null);
  // One key per page: pressing Place order again after a lost answer returns the same order (BUG-42).
  const key=useRef("");
  function failed(error:{code:string;message:string;field_errors?:{order_id:string;order_number:string}}){if(error.code==="ORDER_ALREADY_PLACED"&&error.field_errors?.order_id){setPlaced(error.field_errors);return Error(error.message);}return Error(`${error.code}: ${error.message}`);}
  useEffect(()=>{fetch(`/api/orders/quote/${quoteId}`,{cache:"no-store"}).then(async r=>{const b=await r.json();if(!r.ok)throw failed(b.error);setAccount(b.account_name??"");setQ(b.quote);}).catch(e=>setError(problemText(e,"Could not load the quote.")));},[quoteId]);
  if(!q)return <main className="order-create"><h1 className="visually-hidden">Order Summary</h1><p role={error?"alert":"status"}>{error||"Loading your server quote…"}</p>{placed&&<p><a href={`/orders/${placed.order_id}`}>Open order {placed.order_number}</a></p>}<a href="/orders">My orders</a></main>;
  const b=q.request_json,revision=q.quote_purpose==="SampleRevision",company=b.buyer_type==="BusinessBuyer",needsId=!revision&&!company;
  const journey=typeof window!=="undefined"?new URLSearchParams(window.location.search).get("journey_id"):null;
  const edit=`/orders/new?design_id=${b.design_id}${q.order_id?`&order_id=${q.order_id}`:`&quote_id=${q.quote_id}`}${journey?`&journey_id=${encodeURIComponent(journey)}`:""}`;
  const self=(company?account:b.buyer_legal_name)===b.recipient_name&&b.contact_phone===b.phone;
  async function submit(){
    if(needsId&&!citizenIdOk(cleanCitizenId(citizenId))){setIdError("Enter the 12 digits on your citizen ID card.");document.getElementById("buyer_citizen_id")?.focus();return;}
    setBusy(true);setError("");key.current||=crypto.randomUUID();
    try{const r=await fetch("/api/orders",{method:"POST",headers:{"content-type":"application/json","Idempotency-Key":key.current},body:JSON.stringify({quote_id:quoteId,...(needsId?{buyer_citizen_id:cleanCitizenId(citizenId)}:{})})}),x=await r.json();if(!r.ok)throw failed(x.error);location.assign(`/orders/${x.order_id}`);}
    catch(e){setError(problemText(e,"Could not submit order."));}finally{setBusy(false);}
  }
  const quantity=Object.values(b.size_quantities as Record<string,number>).reduce((n,v)=>n+Number(v),0);
  const image=(id?:string,stored?:string|null)=>id?{id,url:`/api/designs/images/${id}`}:stored&&q.mockup?{id:stored,url:`/api/design-requests/${q.mockup.request_id}/versions/${q.design_version_id}/images/${stored}`}:null;
  const front=image(b.front_asset_id,q.mockup?.front),back=image(b.back_asset_id,q.mockup?.back),left=image(b.left_asset_id),right=image(b.right_asset_id);
  return <main className="orders-page order-create checkout">
    <CheckoutHeader title={revision?"Revised Sample Quote":"Order Summary"}>{revision?"Review the server-calculated quote before applying the new design to this order.":"Check your design, contract and delivery details before placing your order."}</CheckoutHeader>
    <div className="order-create-grid">
    <div className="order-create-fields">
    <section className="order-card order-design-card">
      <h2><i>1</i> {q.product_name}</h2>
      {(front||back)&&<DesignFiles front={front} back={back} left={left} right={right} logos={[]}/>}
      <DesignSpec spec={q.design_spec}/>
      <dl className="order-facts">
        <div><dt>Quantities</dt><dd>{sizesLabel(b.size_quantities)}</dd></div>
        <div><dt>Physical sample</dt><dd>{q.sample_choice==="Skipped"?"None":q.sample_choice==="Requested"?"Requested":"Required"}</dd></div>
        <div><dt>Production terms</dt><dd>{q.merge_opt_in?`Flexible (policy ${q.merge_policy_version}): wait up to 7 working days, then 8–14 working days; maximum readiness working day 21`:q.request_json.batch?<><span>Batch</span> {b.batch.target} · <span>Free registration. Delivery is an estimate until the batch closes.</span></>:"Standard: 7 calendar days from verified deposit"}</dd></div>
      </dl>
    </section>
    <section className="order-card">
      <div className="order-card-head"><h2><i>2</i> Information printed in the contract</h2>{!revision&&<a href={`${edit}#contract`}>Edit contract details</a>}</div>
      <dl className="order-facts quote-facts"><div><dt>Buyer</dt><dd>{buyerLabel(b.buyer_type)}</dd></div><div><dt>{company?"Company name":"Full name"}</dt><dd>{b.buyer_legal_name}</dd></div>{company&&<div><dt>Tax ID</dt><dd>{b.buyer_tax_id}</dd></div>}<div><dt>{company?"Registered business address":"Contract address"}</dt><dd>{b.billing_address}</dd></div>{company&&b.signer_position&&<div><dt>Contract signer</dt><dd>{account} · {b.signer_position}</dd></div>}{b.contact_phone&&<div><dt>Phone or Zalo</dt><dd>{b.contact_phone}</dd></div>}{b.contact_email&&<div><dt>Email</dt><dd>{b.contact_email}</dd></div>}</dl>
      {needsId&&<div className="order-field"><label htmlFor="buyer_citizen_id">Citizen ID number (CCCD) *</label><input id="buyer_citizen_id" inputMode="numeric" autoComplete="off" maxLength={16} value={citizenId} onChange={e=>{setCitizenId(e.target.value);setIdError("");}} aria-required="true" aria-invalid={!!idError} aria-describedby={`hint_citizen_id${idError?" err_citizen_id":""}`}/><small id="hint_citizen_id" className="order-hint">12 digits, used only in your contract. No photo is needed.</small>{idError&&<small id="err_citizen_id" className="field-error">{idError}</small>}</div>}</section>
    <section className="order-card"><div className="order-card-head"><h2><i>3</i> Delivery</h2>{!revision&&<a href={`${edit}#delivery`}>Edit delivery details</a>}</div>
      <dl className="order-facts quote-facts"><div><dt>Recipient</dt><dd><span>{b.recipient_name}</span>{self&&<> <span>(you)</span></>}</dd></div><div><dt>Recipient phone</dt><dd>{b.phone}</dd></div><div><dt>Delivery address</dt><dd>{fullAddress(b)}</dd></div>{b.needed_by&&<div><dt>Needed by</dt><dd>{String(b.needed_by).split("-").reverse().join("/")}</dd></div>}</dl></section>
    </div>
    <aside className="order-card quote-summary checkout-price">
      <QuotePrices quote={q} quantity={quantity}/>
      <Countdown until={q.expires_at} refresh={edit}/>
      <ol className="order-next-steps" aria-label="What happens next">
        {q.sample_choice!=="Skipped"&&<li>Receive and approve sample</li>}
        {b.batch?<li>When the batch closes, sign the contract and pay the deposit</li>:<><li>Sign the contract</li><li>Pay the deposit</li></>}
      </ol>
    {error&&<Problem className="order-quote-error" text={error}>{error.startsWith("QUOTE_STALE")&&<> <a href={edit}>Refresh quote</a> (open your order details and continue to get a new one).</>}{placed&&<> <a href={`/orders/${placed.order_id}`}>Open order {placed.order_number}</a></>}</Problem>}
    <button className="order-primary" disabled={busy} onClick={submit}>{busy?"Submitting…":revision?"Accept revised quote":"Place order"}</button><a className="order-back" href={edit}>Edit order details</a></aside></div></main>;
}
