"use client";
import {useEffect,useRef,useState,type ReactNode} from "react";
type Data={needs_approval:boolean;due_vnd:number;current:{status:string;reason:string;fee_vnd:number|null}|null};
const money=(n:number)=>`${Number(n).toLocaleString("vi-VN")} ₫`;
/** Owner decision 2026-12-20: after design or sample work, the Customer confirms the fee and cancels in one step. */
export function CancelRequest({orderId,requestId,fallback=null}:{orderId?:string;requestId?:string;fallback?:ReactNode}){
  const [data,setData]=useState<Data|null>(null),[open,setOpen]=useState(false),[reason,setReason]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const popup=useRef<HTMLDialogElement>(null);
  const subject:Record<string,string>=orderId?{order_id:orderId}:{request_id:requestId!};
  useEffect(()=>{fetch(`/api/cancellations?${new URLSearchParams(subject)}`,{cache:"no-store"}).then(async r=>{const b=await r.json();if(!r.ok)throw Error(b.error.message);setData(b);}).catch(e=>setError(e.message));},[orderId,requestId]);
  const reset=()=>{popup.current?.close();setOpen(false);setReason("");setError("");};
  async function confirm(){setBusy(true);setError("");try{const r=await fetch("/api/cancellations",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({...subject,reason,due_vnd:data!.due_vnd})}),b=await r.json();if(!r.ok)throw Error(b.error.message);location.reload();}catch(e){setError(e instanceof Error?e.message:"Action failed.");setBusy(false);}}
  if(!data)return error?<p role="alert">{error}</p>:null;
  if(!data.needs_approval)return <>{data.current&&<p className="cancel-request" role="status"><span>Cancelled by the customer</span>{Number(data.current.fee_vnd)>0&&<> · <span>Paid (simulated)</span> <b>{money(data.current.fee_vnd!)}</b></>}</p>}{fallback}</>;
  return <div className="cancel-area">
    {!open&&<button type="button" className="cancel-open" onClick={()=>setOpen(true)}>Cancel request</button>}
    {open&&<section className="cancel-request" aria-label="Cancel request">
      <label>Cancellation reason<textarea maxLength={500} autoFocus value={reason} onChange={e=>setReason(e.target.value)}/></label>
      <div className="cancel-buttons"><button type="button" className="is-secondary" onClick={reset}>Back</button><button type="button" disabled={!reason.trim()} onClick={()=>popup.current?.showModal()}>Send cancel request</button></div>
    </section>}
    <dialog ref={popup} className="cancel-popup" aria-labelledby="cancel-popup-title" onCancel={e=>{e.preventDefault();if(!busy)reset();}}>
      <h2 id="cancel-popup-title">Are you sure you want to cancel?</h2>
      {data.due_vnd>0?<><p>{orderId?"To cancel, you need to pay the fees for the work done:":"To cancel, you need to pay the design fee:"}</p><p><b>{money(data.due_vnd)}</b></p></>:<p>No fee is due.</p>}
      {error&&<p role="alert">{error}</p>}
      <div className="cancel-buttons"><button type="button" className="is-secondary" disabled={busy} onClick={reset}>Keep</button><button type="button" disabled={busy} onClick={()=>void confirm()}>{data.due_vnd>0?"Pay and cancel":"Cancel request"}</button></div>
    </dialog>
  </div>;
}
