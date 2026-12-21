"use client";
import {Breadcrumbs} from "../../breadcrumbs";
import { DesignFiles, DesignSpec, MoneySummary, type DesignSpecData } from "@weavelink/auth/order-parts";
import {useEffect,useState} from "react";
import {buyerLabel,sizesLabel} from "../../../lib/order-format";
import {citizenIdOk,cleanCitizenId,fullAddress} from "../../../../../../packages/domain/orders/buyer-input";
type Quote={design_spec?:DesignSpecData|null;quote_id:string;request_json:Record<string,any>;merchandise_subtotal_vnd:number;shipping_vnd:number;tax_vnd:number;design_fee_vnd:number;sample_fee_vnd?:number;total_vnd:number;expires_at:string;order_id?:string;quote_purpose?:string;merge_opt_in?:boolean;merge_discount_vnd?:number;merge_policy_version?:string|null};
const vnd=(n:unknown)=>`${Number(n).toLocaleString("vi-VN")} VND`;
export function QuoteSummary({quoteId}:{quoteId:string}){
  const [q,setQ]=useState<Quote|null>(null),[account,setAccount]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false),[citizenId,setCitizenId]=useState(""),[idError,setIdError]=useState("");
  useEffect(()=>{fetch(`/api/orders/quote/${quoteId}`,{cache:"no-store"}).then(async r=>{const b=await r.json();if(!r.ok)throw Error(`${b.error.code}: ${b.error.message}`);setAccount(b.account_name??"");setQ(b.quote);}).catch(e=>setError(e.message));},[quoteId]);
  if(!q)return <main className="order-create"><h1 className="visually-hidden">Order Summary</h1><p role={error?"alert":"status"}>{error||"Loading your server quote…"}</p><a href="/orders">My orders</a></main>;
  const b=q.request_json,revision=q.quote_purpose==="SampleRevision",company=b.buyer_type==="BusinessBuyer",needsId=!revision&&!company;
  const journey=typeof window!=="undefined"?new URLSearchParams(window.location.search).get("journey_id"):null;
  const edit=`/orders/new?design_id=${b.design_id}${q.order_id?`&order_id=${q.order_id}`:`&quote_id=${q.quote_id}`}${journey?`&journey_id=${encodeURIComponent(journey)}`:""}`;
  const self=(company?account:b.buyer_legal_name)===b.recipient_name&&b.contact_phone===b.phone;
  async function submit(){
    if(needsId&&!citizenIdOk(cleanCitizenId(citizenId))){setIdError("Enter the 12 digits on your citizen ID card.");document.getElementById("buyer_citizen_id")?.focus();return;}
    setBusy(true);setError("");
    try{const r=await fetch("/api/orders",{method:"POST",headers:{"content-type":"application/json","Idempotency-Key":crypto.randomUUID()},body:JSON.stringify({quote_id:quoteId,...(needsId?{buyer_citizen_id:cleanCitizenId(citizenId)}:{})})}),x=await r.json();if(!r.ok)throw Error(`${x.error.code}: ${x.error.message}`);location.assign(`/orders/${x.order_id}`);}
    catch(e){setError(e instanceof Error?e.message:"Could not submit order.");}finally{setBusy(false);}
  }
  return <main className="order-create"><Breadcrumbs trail={[["My orders","/orders"],["Review quote"]]}/><div className="order-create-heading"><span/><h1>{revision?"Revised Sample Quote":"Order Summary"}</h1><p>{revision?"Review the server-calculated quote before applying the new design to this order.":"Review the server-calculated quote before creating your order."}</p></div>
  <section className="order-card quote-summary"><h2>{b.buyer_legal_name} · {buyerLabel(b.buyer_type)}</h2>
    <dl className="order-facts quote-facts"><div><dt>Quantities</dt><dd>{sizesLabel(b.size_quantities)}</dd></div><div><dt>Production terms</dt><dd>{q.merge_opt_in?`Flexible (policy ${q.merge_policy_version}): wait up to 7 working days, then 8–14 working days; maximum readiness working day 21`:q.request_json.batch?`Batch ${q.request_json.batch.target}: you join for free now; you sign and pay the deposit after the batch closes. Delivery date is an estimate.`:"Standard: 7 calendar days from verified deposit"}</dd></div></dl>
    <DesignSpec spec={q.design_spec}/>
    {b.front_asset_id&&<DesignFiles front={{id:b.front_asset_id,url:`/api/designs/images/${b.front_asset_id}`}} back={{id:b.back_asset_id,url:`/api/designs/images/${b.back_asset_id}`}} logos={[]}/>}
    <MoneySummary className="order-money" totalLabel="Total" total={vnd(q.total_vnd)} rows={[["Merchandise subtotal",vnd(q.merchandise_subtotal_vnd)],["Flexible discount",`${Number(q.merge_discount_vnd)?"− ":""}${vnd(q.merge_discount_vnd??0)}`],["Shipping",vnd(q.shipping_vnd)],["Tax","0 VND"],["Design service fee",vnd(q.design_fee_vnd)],...(Number(q.sample_fee_vnd)>0?[["Sample fee",vnd(q.sample_fee_vnd)] as const]:[])]}/>
    <p className="order-muted">Quote expires {new Date(q.expires_at).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})}</p>
    <div className="quote-block"><h3>Information printed in the contract</h3>{!revision&&<a href={`${edit}#contract`}>Edit contract details</a>}
      <dl className="order-facts quote-facts"><div><dt>{company?"Company name":"Full name"}</dt><dd>{b.buyer_legal_name}</dd></div>{company&&<div><dt>Tax ID</dt><dd>{b.buyer_tax_id}</dd></div>}<div><dt>{company?"Registered business address":"Contract address"}</dt><dd>{b.billing_address}</dd></div>{company&&b.signer_position&&<div><dt>Contract signer</dt><dd>{account} · {b.signer_position}</dd></div>}{b.contact_phone&&<div><dt>Phone or Zalo</dt><dd>{b.contact_phone}</dd></div>}{b.contact_email&&<div><dt>Email</dt><dd>{b.contact_email}</dd></div>}</dl>
      {needsId&&<div className="order-field"><label htmlFor="buyer_citizen_id">Citizen ID number (CCCD) *</label><input id="buyer_citizen_id" inputMode="numeric" autoComplete="off" maxLength={16} value={citizenId} onChange={e=>{setCitizenId(e.target.value);setIdError("");}} aria-required="true" aria-invalid={!!idError} aria-describedby={`hint_citizen_id${idError?" err_citizen_id":""}`}/><small id="hint_citizen_id" className="order-hint">12 digits, used only in your contract. No photo is needed.</small>{idError&&<small id="err_citizen_id" className="field-error">{idError}</small>}</div>}</div>
    <div className="quote-block"><h3>Delivery</h3>{!revision&&<a href={`${edit}#delivery`}>Edit delivery details</a>}
      <dl className="order-facts quote-facts"><div><dt>Recipient</dt><dd><span>{b.recipient_name}</span>{self&&<> <span>(you)</span></>}</dd></div><div><dt>Recipient phone</dt><dd>{b.phone}</dd></div><div><dt>Delivery address</dt><dd>{fullAddress(b)}</dd></div></dl></div>
    <ol className="order-next-steps" aria-label="What happens next">{q.request_json.batch?<><li>Dony reviews your digital design</li><li>You approve it and, if required, approve your sample</li><li>When the batch closes, sign the contract and pay the deposit</li></>:<><li>Dony reviews your digital design</li><li>You approve it, then a physical sample is sent</li><li>Approve the sample, sign the contract, pay the deposit</li></>}</ol>
    {error&&<p role="alert" className="order-quote-error">{error}{error.startsWith("QUOTE_STALE")&&<> <a href={edit}>Refresh quote</a> (open your order details and continue to get a new one).</>}</p>}
    <button className="order-primary" disabled={busy} onClick={submit}>{busy?"Submitting…":revision?"Accept revised quote":"Place order"}</button><a className="order-back" href={edit}>Edit order details</a></section></main>;
}
