"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {CheckoutHeader,vnd} from "../orders/checkout";
import {sizesLabel} from "../../lib/order-format";

type Row={quote_request_id:string;design_id:string;product_name:string;quantity:number;size_quantities:Record<string,number>;total_vnd:string|null;valid_until:string|null;created_at:string;status:"Requested"|"Quoted"|"Expired"|"Ordered"};
const label={Requested:"Waiting for Dony to quote",Quoted:"Quoted",Expired:"Quote expired",Ordered:"Ordered"};
const day=(t:string)=>new Date(t).toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"});

export function QuoteRequests(){
  const [rows,setRows]=useState<Row[]>(),[error,setError]=useState(""),[busy,setBusy]=useState("");
  useEffect(()=>{fetch("/api/orders/quote-requests",{cache:"no-store"}).then(async r=>{const b=await r.json();if(!r.ok)throw Error(b.error?.message);setRows(b.requests);}).catch(e=>setError(e.message||"Quote requests are unavailable."));},[]);
  async function order(id:string){
    setBusy(id);setError("");
    try{const r=await fetch(`/api/orders/quote-requests/${id}`,{method:"POST",headers:{"content-type":"application/json"},body:"{}"}),b=await r.json();if(!r.ok)throw Error(b.error?.message);location.assign(`/orders/summary?quote_id=${b.quote_id}`);}
    catch(e){setError(e instanceof Error&&e.message?e.message:"The order could not be started.");setBusy("");}
  }
  return <main className="orders-page order-create checkout">
    <CheckoutHeader title="My quote requests">Large orders are priced by Dony. A price is valid for 7 days.</CheckoutHeader>
    <div className="order-create-fields">
    {error&&<p role="alert" className="order-quote-error">{error}</p>}
    {!rows&&!error&&<p role="status">Loading…</p>}
    {rows&&!rows.length&&<p>No quote requests yet. <Link href="/designs">Open my designs</Link></p>}
    {rows?.map(r=><section className="order-card" key={r.quote_request_id}>
      <h2>{r.product_name}</h2>
      <div><strong>{r.quantity} pcs</strong> · {day(r.created_at)} · <b className="order-pill">{label[r.status]}</b></div>
      {r.size_quantities&&<p className="order-muted">{sizesLabel(r.size_quantities)}</p>}
      {r.total_vnd&&<dl className="order-money"><div><dt>Total price</dt><dd>{vnd(r.total_vnd)}</dd></div>{r.status==="Quoted"&&r.valid_until&&<div><dt>Valid until</dt><dd>{new Date(r.valid_until).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})}</dd></div>}</dl>}
      {r.status==="Quoted"&&<button type="button" className="order-primary" disabled={!!busy} onClick={()=>void order(r.quote_request_id)}>Order at this price</button>}
      {r.status==="Expired"&&<Link href={`/orders/new?design_id=${r.design_id}`}>Request a new quote</Link>}
    </section>)}
    </div>
  </main>;
}
