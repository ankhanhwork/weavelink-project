import type {ReactNode} from "react";
import {MoneySummary} from "@weavelink/auth/order-parts";
import {Breadcrumbs} from "../breadcrumbs";
import {Seam} from "../home/seam";
import "../account-lists.css";
import "./checkout.css";

export function CheckoutHeader({title, children}: {title:string; children:ReactNode}) {
  return <div className="list-hero">
    <Breadcrumbs trail={[["My orders","/orders"],[title]]}/>
    <div className="dg-heading"><div className="orders-heading">
      <p className="list-kicker"><span/>My account</p>
      <h1>{title}</h1><p>{children}</p>
    </div></div>
    <div className="list-hero-seam"><Seam color="#F5F6FC" below /></div>
  </div>;
}

export type QuotePrices = {
  product_name:string; merchandise_subtotal_vnd:number; shipping_vnd:number; tax_vnd:number;
  design_fee_vnd:number; sample_fee_vnd:number; merge_discount_vnd?:number; total_vnd:number;
  sample_choice:"Skipped"|"Required"|"Requested"; expires_at:string;
};
export const vnd=(n:unknown)=>Number(n).toLocaleString("vi-VN")+" VND";

export function QuotePrices({quote:q, quantity, subtotal=Number(q.merchandise_subtotal_vnd), total=Number(q.total_vnd)}:
  {quote:QuotePrices; quantity:number; subtotal?:number; total?:number}) {
  const discount=Number(q.merge_discount_vnd??0);
  return <>
    <div className="quote-title"><h2>Your quote</h2><strong>{q.product_name}</strong></div>
    <dl className="order-money">
      <div><dt>Total quantity</dt><dd>{quantity} pcs</dd></div>
      {quantity>0&&subtotal%quantity===0&&<div><dt>Price per garment</dt><dd>{vnd(subtotal/quantity)}</dd></div>}
    </dl>
    <MoneySummary className="order-money" totalLabel="Total" total={vnd(total)} rows={[
      ["Merchandise subtotal",vnd(subtotal)],
      ["Flexible discount",(discount?"− ":"")+vnd(discount)],
      ["Shipping",vnd(q.shipping_vnd)],["Tax",vnd(q.tax_vnd)],
      ["Design service fee",vnd(q.design_fee_vnd)],
      ...(q.sample_choice!=="Skipped"||Number(q.sample_fee_vnd)>0?[["Sample fee",Number(q.sample_fee_vnd)?vnd(q.sample_fee_vnd):"Free"] as const]:[])
    ]}/>
    <p className="quote-expiry">Quote expires <time dateTime={q.expires_at}>{new Date(q.expires_at).toLocaleString("en-GB",{timeZone:"Asia/Ho_Chi_Minh",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"})}</time></p>
  </>;
}
