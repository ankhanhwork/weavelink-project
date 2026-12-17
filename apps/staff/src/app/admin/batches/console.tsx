"use client";
import {useCallback,useEffect,useState} from "react";

// MFG-10 v5.0 S46 Batch console.
type Batch={batch_id:string;sku:string;name:string;material:string|null;fabric_color:string;target:number;floor:number;maximum:number;status:string;closes_on:string;closed_on:string|null;signing_deadline:string|null;extended:boolean;
 reserved:number;ready:number;signed:number;earliest_needed_by:string|null;can_confirm:boolean;can_extend:boolean;can_cancel:boolean};
const statusText:Record<string,string>={Open:"Open",Shortfall:"Below floor at closing date",Signing:"Signing window",Confirmed:"Confirmed — ready to produce",Cancelled:"Cancelled",Completed:"Completed"};

export function BatchConsole(){
 const[rows,setRows]=useState<Batch[]|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState("");
 const load=useCallback(async()=>{try{const r=await fetch("/api/admin/batches",{cache:"no-store"}),b=await r.json();if(!r.ok)throw Error(b.error?.message??"Could not load batches.");setRows(b.batches);setError("");}catch(e){setError(e instanceof Error?e.message:"Could not load batches.");}},[]);
 useEffect(()=>{void load();},[load]);
 async function act(id:string,action:string){
  if(action==="cancel"&&!confirm("Cancel this batch? Customers will be asked to order alone or cancel."))return;
  setBusy(id+action);try{const r=await fetch(`/api/admin/batches/${id}`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action})}),b=await r.json();if(!r.ok)throw Error(b.error?.message??"Action failed.");await load();}catch(e){setError(e instanceof Error?e.message:"Action failed.");}finally{setBusy("");}
 }
 return <section>
  <div className="staff-order-head"><div><p className="plan-eyebrow">MFG-10 Batch</p><h1>Batches</h1>
   <ul className="plan-rules"><li>A batch closes early when ready garments reach the target, otherwise on its closing date.</li><li>Customers sign and pay the deposit within 1 working day after closing.</li><li>Confirm the run after the signing window when signed garments reach the floor (70%); then buy fabric.</li></ul></div></div>
  {error&&<p role="alert" className="staff-order-error">{error}</p>}
  {!rows?<p>Loading…</p>:!rows.length?<p className="staff-order-muted">No batches yet. Batches open when a customer joins one from Create order.</p>:
  <table className="staff-order-table"><thead><tr><th scope="col">Product</th><th scope="col">Fabric / colour</th><th scope="col">Target</th><th scope="col" className="num">Ready</th><th scope="col" className="num">Waiting for sample</th><th scope="col" className="num">Signed</th><th scope="col">Closing</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead>
   <tbody>{rows.map(b=><tr key={b.batch_id}>
    <td>{b.name}<br/><small>{b.sku}</small></td><td>{b.material??"—"} / {b.fabric_color}</td>
    <td>Batch {b.target}<br/><small>floor {b.floor} · max {b.maximum}</small></td>
    <td className="num">{b.ready}</td><td className="num">{b.reserved}</td><td className="num">{b.signed}</td>
    <td>{b.closes_on}{b.extended?" (extended)":""}{b.signing_deadline?<><br/><small>sign by {b.signing_deadline}</small></>:null}</td>
    <td>{statusText[b.status]??b.status}</td>
    <td>{b.can_confirm&&<button type="button" disabled={!!busy} onClick={()=>act(b.batch_id,"confirm")}>Confirm run</button>}{" "}
     {b.can_extend&&<button type="button" disabled={!!busy} onClick={()=>act(b.batch_id,"extend")}>Extend once</button>}{" "}
     {b.can_cancel&&<button type="button" disabled={!!busy} onClick={()=>act(b.batch_id,"cancel")}>Cancel</button>}</td>
   </tr>)}</tbody></table>}
 </section>;
}
