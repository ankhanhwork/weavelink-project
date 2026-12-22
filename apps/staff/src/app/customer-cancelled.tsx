"use client";
import {useEffect,useState} from "react";
import {confirmDialog} from "../../../../packages/auth/src/confirm-dialog";
/** Owner decision 2026-12-22: the Customer pays the fee, Sales Admin confirms it, then the cancellation is accepted. */
export function CustomerCancelled({requestId,orderId,canConfirm=false}:{requestId?:string;orderId?:string;canConfirm?:boolean}){
  const [value,setValue]=useState<{cancellation_id:string;status:string;reason:string;fee_vnd:number}|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
  useEffect(()=>{fetch(`/api/admin/cancellations?${new URLSearchParams(orderId?{order_id:orderId}:{request_id:requestId!})}`,{cache:"no-store"}).then(r=>r.ok?r.json():null).then(b=>setValue(b?.cancellation??null)).catch(()=>{});},[requestId,orderId]);
  if(!value)return null;
  const waiting=value.status==="Paid";
  async function confirm(){
    if(!await confirmDialog("Confirm that the fee was received? The cancellation cannot be undone."))return;
    setBusy(true);setError("");
    try{const r=await fetch("/api/admin/cancellations",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({cancellation_id:value!.cancellation_id})}),b=await r.json();if(!r.ok)throw Error(b.error.message);location.reload();}
    catch(e){setError(e instanceof Error?e.message:"Action failed.");setBusy(false);}
  }
  return <div className="staff-order-banner" role="status"><b>{waiting?"Cancellation waiting for your confirmation":"Cancelled by the customer"}</b>{Number(value.fee_vnd)>0&&<> · <span>Paid (simulated)</span> <b>{Number(value.fee_vnd).toLocaleString("vi-VN")} ₫</b></>} · <span>{value.reason}</span>
    {waiting&&canConfirm&&<> <button type="button" disabled={busy} onClick={()=>void confirm()}>Confirm payment and cancel</button></>}
    {error&&<span role="alert"> {error}</span>}</div>;
}
