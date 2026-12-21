"use client";
import Link from "next/link";
import {useEffect,useState} from "react";

type Row={quote_request_id:string;design_id:string;product_name:string;quantity:number;total_vnd:string|null;valid_until:string|null;created_at:string;status:"Requested"|"Quoted"|"Expired"|"Ordered"};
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
  return <main className="order-create">
    <h1>My quote requests</h1>
    <p>Large orders are priced by Dony. A price is valid for 7 days.</p>
    {error&&<p role="alert" className="order-quote-error">{error}</p>}
    {!rows&&!error&&<p role="status">Loading…</p>}
    {rows&&!rows.length&&<p>No quote requests yet. <Link href="/designs">Open my designs</Link></p>}
    {rows?.map(r=><section className="order-card" key={r.quote_request_id}>
      <h2>{r.product_name}</h2>
      <p>{r.quantity} pcs · {day(r.created_at)} · <b>{label[r.status]}</b></p>
      {r.total_vnd&&<p>Total price: <b>{Number(r.total_vnd).toLocaleString("vi-VN")} VND</b>{r.status==="Quoted"&&r.valid_until?<> · Valid until {day(r.valid_until)}</>:null}</p>}
      {r.status==="Quoted"&&<button type="button" className="order-primary" disabled={!!busy} onClick={()=>void order(r.quote_request_id)}>Order at this price</button>}
      {r.status==="Expired"&&<Link href={`/orders/new?design_id=${r.design_id}`}>Request a new quote</Link>}
    </section>)}
  </main>;
}
