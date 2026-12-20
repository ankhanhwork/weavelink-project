"use client";
import {useEffect,useState} from "react";
/** Owner decision 2026-12-20: Customers cancel and pay directly, so Staff only need to see that it happened. */
export function CustomerCancelled({orderId,requestId}:{orderId?:string;requestId?:string}){
  const [value,setValue]=useState<{reason:string;fee_vnd:number;decided_at:string}|null>(null);
  useEffect(()=>{fetch(`/api/admin/cancellations?${new URLSearchParams(orderId?{order_id:orderId}:{request_id:requestId!})}`,{cache:"no-store"}).then(r=>r.ok?r.json():null).then(b=>setValue(b?.cancellation??null)).catch(()=>{});},[orderId,requestId]);
  if(!value)return null;
  return <p className="staff-order-banner" role="status"><b>Cancelled by the customer</b>{Number(value.fee_vnd)>0&&<> · <span>Paid (simulated)</span> <b>{Number(value.fee_vnd).toLocaleString("vi-VN")} ₫</b></>} · <span>{value.reason}</span></p>;
}
