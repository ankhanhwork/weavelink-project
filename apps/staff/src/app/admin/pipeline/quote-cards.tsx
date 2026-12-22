"use client";
import {useCallback,useEffect,useState,type ReactNode} from "react";
import Link from "next/link";
import {goTab,Properties} from "./case-parts";
import {avatarColour,initials} from "../../../lib/pipeline-card";

export type QuoteRequest={quote_request_id:string;reference:string;consultation_id:string|null;customer_name:string;customer_model:string;product:string;quantity:number;sizes:Record<string,number>|null;phone:string|null;total_vnd:number|null;valid_until:string|null;created_at:string;owner_name:string|null;status:"Requested"|"Quoted"|"Expired"};
export const quoteColumn={Requested:"Waiting for Dony to quote",Quoted:"Quoted",Expired:"Quoted"} as const;
const day=(t:string)=>new Date(t).toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"});
const vnd=(n:number)=>`${Number(n).toLocaleString("vi-VN")} VND`;

/** The board works without this list (older database): a failed read just leaves the quote sub-columns empty. */
export function useQuoteRequests(){
  const [quotes,setQuotes]=useState<QuoteRequest[]>([]),[canPrice,setCanPrice]=useState(false),[loaded,setLoaded]=useState(false);
  const load=useCallback(()=>{void fetch("/api/sales/quote-requests",{cache:"no-store"}).then(async r=>{if(!r.ok)return;const b=await r.json();setQuotes(b.requests);setCanPrice(b.can_price);}).catch(()=>{}).finally(()=>setLoaded(true));},[]);
  useEffect(()=>{load();window.addEventListener("lead:refresh",load);return()=>window.removeEventListener("lead:refresh",load);},[load]);
  return {quotes,canPrice,loaded,reload:load};
}

export function QuoteCard({quote,onOpen}:{quote:QuoteRequest;onOpen:()=>void}){
  return <article className={`pb-card${quote.owner_name?"":" is-unassigned"}`} onClick={onOpen}>
    <div className="pb-card-head"><span className="pb-avatar" style={{background:avatarColour(quote.customer_name)}} aria-hidden="true">{initials(quote.customer_name)}</span><div><h3><button type="button" aria-label={`${quote.reference} ${quote.customer_name}`} onClick={onOpen}>{quote.customer_name}</button></h3><small>{quote.reference}</small></div></div>
    <p className="pb-summary"><span>{quote.quantity} pcs · {quote.product}</span></p>
    {quote.phone&&<p className="pb-meta"><span>{quote.phone}</span></p>}
    <p className={`pb-next is-${quote.status==="Quoted"?"customer":"dony"}`}>{quote.status==="Expired"?<span className="pb-expired">Quote expired</span>:<span>{quote.status==="Requested"?"Send the price":"Place the order"}</span>}</p>
    <footer className="pb-card-foot"><span className="pb-owner">{quote.owner_name??<em>No Sales yet</em>}<small> · {day(quote.created_at)}</small></span></footer>
  </article>;
}

function PriceForm({quote,onDone}:{quote:QuoteRequest;onDone:()=>void}){
  const [price,setPrice]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
  async function send(){
    setBusy(true);setError("");
    try{const r=await fetch("/api/sales/quote-requests",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({quote_request_id:quote.quote_request_id,total_vnd:Number(price)})}),b=await r.json();if(!r.ok)throw Error(b.error?.message);setPrice("");onDone();}
    catch(e){setError(e instanceof Error&&e.message?e.message:"The price could not be saved.");}
    finally{setBusy(false);}
  }
  return <form className="cd-price" onSubmit={e=>{e.preventDefault();void send();}}>
    <label>Total price in VND, delivery and fees included<input type="number" required min={100000} step={1000} value={price} onChange={e=>setPrice(e.target.value)}/></label>
    <button type="submit" disabled={busy||!price}>{quote.total_vnd?"Send a new price":"Send the price"}</button>
    <small>The price is valid for 7 days from the moment you send it.</small>
    {error&&<p role="alert" className="pipeline-error">{error}</p>}
  </form>;
}
type Version={key:string;kind:"website"|"dony";at:string;product:string|null;quantity:number|null;subtotal_vnd:number|null;shipping_vnd:number|null;total_vnd:number|null;valid_until:string|null;status:string;order_number:string|null};
const STATUS:Record<string,string>={Ordered:"Ordered",Valid:"Still valid",Expired:"Quote expired",Replaced:"Replaced",Waiting:"Waiting for Dony to quote"};

/** Every price this case has had, newest first, each one folded. `orderPrice` is the price the order was placed at. */
export function QuoteHistory({leadId,quotes,canPrice,onDone,orderPrice,orderNumber}:{leadId:string|null;quotes:QuoteRequest[];canPrice:boolean;onDone:()=>void;orderPrice?:ReactNode;orderNumber?:string}){
  const [history,setHistory]=useState<Version[]|"loading"|"error">("loading"),[tick,setTick]=useState(0);
  useEffect(()=>{
    if(!leadId)return;
    const controller=new AbortController();
    setHistory("loading");
    void fetch(`/api/sales/quote-requests?lead=${leadId}`,{cache:"no-store",signal:controller.signal})
      .then(async r=>{
        const versions=r.ok?(await r.json()).versions:null;
        if(!controller.signal.aborted)setHistory(Array.isArray(versions)?versions:"error");
      })
      .catch(()=>{if(!controller.signal.aborted)setHistory("error");});
    return ()=>controller.abort();
  },[leadId,tick]);
  const fallback:Version[]=quotes.map(q=>({key:q.quote_request_id,kind:"dony",at:q.created_at,product:q.product,quantity:q.quantity,subtotal_vnd:null,shipping_vnd:null,total_vnd:q.total_vnd,valid_until:q.valid_until,status:q.status==="Requested"?"Waiting":q.status==="Quoted"?"Valid":"Expired",order_number:null}));
  // The order's own price is shown first, so the same quote is not listed twice.
  const versions=(leadId&&Array.isArray(history)?history:fallback).filter(v=>!orderNumber||v.order_number!==orderNumber),total=versions.length+(orderPrice?1:0);
  if(leadId&&Array.isArray(history)&&!total&&!quotes.length)return <p className="cd-block cd-empty">The customer has not asked for a price yet. A price appears here after they request it on the website.</p>;
  return <>
    {leadId&&history==="loading"&&<p className="cd-block cd-empty" role="status">Loading quote history…</p>}
    {leadId&&history==="error"&&<div className="cd-block" role="alert">
      <span>Could not load quote history.</span>{" "}
      <button type="button" className="cd-more" onClick={()=>setTick(n=>n+1)}>Retry</button>
    </div>}
    {quotes.filter(()=>canPrice).map(q=><section className="cd-block" key={q.quote_request_id}><h3><span>Quote request</span> {q.reference}</h3><p className="cd-line"><span>{q.quantity} pcs · {q.product}</span></p><PriceForm quote={q} onDone={()=>{setTick(n=>n+1);onDone();}}/></section>)}
    {orderPrice&&<details className="cd-block cd-fold" open><summary><b>Version {total}</b><span>Price on the order</span><span>{orderNumber}</span><span className="cd-final">Final — ordered</span></summary>{orderPrice}<button type="button" className="cd-more" onClick={()=>goTab("order")}>Open order {orderNumber}</button></details>}
    {versions.map((v,i)=><details className="cd-block cd-fold" key={v.key} open={!orderPrice&&i===0}>
      <summary><b>Version {versions.length-i}</b><time>{day(v.at)}</time><span>{v.total_vnd?vnd(v.total_vnd):"—"}</span><span className="pipeline-badge">{STATUS[v.status]??v.status}</span></summary>
      <Properties rows={[["Quoted by",v.kind==="dony"?"Dony (large order)":"Website (automatic)"],["Product interest",v.product],["Quantity",v.quantity],["Subtotal",v.subtotal_vnd?vnd(v.subtotal_vnd):null],["Shipping",v.shipping_vnd?vnd(v.shipping_vnd):null],["Quoted price",v.total_vnd?vnd(v.total_vnd):null],["Valid until",v.valid_until?day(v.valid_until):null],["Order",v.order_number]]}/>
    </details>)}
  </>;
}
/** A quote request with no lead behind it keeps its own address. */
export function QuotePage({id,salesView}:{id:string;salesView:boolean}){
  const {quotes,canPrice,loaded,reload}=useQuoteRequests(),quote=quotes.find(x=>x.quote_request_id===id);
  return <main className="sales-pipeline pipeline-case-page">
    <nav className="cd-crumbs" aria-label="Breadcrumb"><Link href={salesView?"/consultant/pipeline":"/admin/pipeline"}>Sales Pipeline</Link></nav>
    {quote?<><header className="case-head"><h1>{quote.customer_name}</h1></header><QuoteHistory leadId={null} quotes={[quote]} canPrice={canPrice} onDone={reload}/></>
      :<p role="status">{loaded?"This quote request is not available. It may already be ordered.":"Loading case…"}</p>}
  </main>;
}
