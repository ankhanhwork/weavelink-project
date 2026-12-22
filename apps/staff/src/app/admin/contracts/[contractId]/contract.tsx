"use client";
import {confirmDialog} from "../../../../../../../packages/auth/src/confirm-dialog";
import {useEffect,useState} from "react";
import { StatusBadge } from "../../../staff-status-badge";
import {depositDueVnd} from "../../../../../../../packages/domain/orders/model";

// S39: one generated contract, its approved sample and payment terms, template version and the unsigned-replacement action.
type Detail={contract:{contract_id:string;order_id:string;version:number;status:string;content_sha256:string;generated_at:string;signed_at:string|null;voided_at:string|null;template_name:string|null;template_version:number|null;contract_total_vnd:number;deposit_percent:number;design_fee_vnd:number;sample_fee_vnd:number;sample_cycle:number;has_pdf:boolean};
 order:{order_id:string;order_number:string;status:string;version:number;buyer_legal_name:string;buyer_type:string;merchandise_subtotal_vnd:number;shipping_vnd:number;tax_vnd:number;design_fee_vnd:number;merge_discount_vnd:number;total_vnd:number;design_version_id:string};
 sample:{sample_id:string;cycle:number;status:string;decided_at:string|null}|null;history:{contract_id:string;version:number;status:string;generated_at:string;template_name:string|null;template_version:number|null}[];templates:{template_id:string;name:string;active_version:number;language:"vi"|"en"}[]};
const vnd=(n:unknown)=>Number(n??0).toLocaleString("vi-VN");
const when=(t:string|null)=>t?new Date(t).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}):"—";
const pill=(s:string)=><StatusBadge status={s}/>;

export function ContractDetail({contractId}:{contractId:string}){
 const[data,setData]=useState<Detail|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false),[templateId,setTemplateId]=useState("");
 useEffect(()=>{fetch(`/api/admin/contracts/${contractId}`,{cache:"no-store"}).then(async r=>{const b=await r.json();if(!r.ok)throw Error(`${b.error.code}: ${b.error.message} · ${b.error.request_id}`);setData(b);}).catch(e=>setError(e.message));},[contractId]);
 if(!data)return <p role={error?"alert":"status"}>{error||"Loading contract…"}</p>;
 const {contract:c,order:o,sample,history}=data,current=history[0]?.contract_id===c.contract_id,canReplace=current&&c.status==="Ready"&&o.status==="PendingContract";
 const tpl=data.templates.find(t=>t.template_id===templateId)??data.templates[0],deposit=depositDueVnd(Number(c.contract_total_vnd),Number(c.deposit_percent));
 async function replace(){if(!tpl||!await confirmDialog("Replace the unsigned contract? The current version becomes Superseded and the Customer must sign the new one."))return;
  setBusy(true);setError("");try{const r=await fetch(`/api/admin/orders/${o.order_id}/actions`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"generate-contract",expected_version:o.version,template_id:tpl.template_id,template_version:tpl.active_version})}),b=await r.json();if(!r.ok)throw Error(`${b.error.code}: ${b.error.message}`);location.assign(`/admin/contracts/${b.contract_id}`);}
  catch(e){setError(e instanceof Error?e.message:"Replacement failed.");setBusy(false);}}
 return <>
  <a className="staff-contract-back" href="/admin/contracts?tab=contracts">← Back to contracts</a>
  <div className="staff-order-head"><div><h1>Contract details</h1><p>Version {c.version} · {c.template_name?`${c.template_name} · template v${c.template_version}`:"Original fixed template"}</p></div><div className="staff-contract-order"><b>Order <a href={`/admin/orders/${o.order_id}`}>#{o.order_number}</a></b> {pill(o.status)}<small>{o.buyer_legal_name}</small></div></div>
  {error&&<p role="alert" className="staff-order-alert">{error}</p>}
  <div className="staff-planning-layout">
   <div className="staff-order-column">
    <section className="staff-order-card"><h2>Approved sample</h2>{sample?<><dl className="staff-order-facts"><div><dt>Sample</dt><dd>{`${sample.sample_id} · cycle ${sample.cycle} · ${sample.status}`}</dd></div><div><dt>Design version</dt><dd>{o.design_version_id}</dd></div><div><dt>Customer approval</dt><dd>{when(sample.decided_at)}</dd></div></dl>
     {sample.status==="Approved"&&<p className="staff-contract-ok">✓ This sample was approved by the customer. The contract binds this sample and design.</p>}</>:<p className="staff-order-muted">No sample record is linked to this contract.</p>}</section>
    <section className="staff-order-card"><h2>Commercial details (VND)</h2><dl className="staff-order-money">
     {[["Merchandise",o.merchandise_subtotal_vnd],["Shipping",o.shipping_vnd],["Tax",o.tax_vnd],["Design fee",c.design_fee_vnd],...(Number(c.sample_fee_vnd)>0?[["Sample fee",c.sample_fee_vnd]]:[]),["Merge discount",o.merge_discount_vnd]].map(([k,v])=><div key={String(k)}><dt>{k}</dt><dd>{vnd(v)}</dd></div>)}
     <div className="is-total"><dt>Total</dt><dd>{vnd(c.contract_total_vnd)}</dd></div><div><dt>{`Deposit (${c.deposit_percent}%)`}</dt><dd>{vnd(deposit)}</dd></div><div><dt>Balance (after delivery receipt)</dt><dd>{vnd(Number(c.contract_total_vnd)-deposit)}</dd></div></dl>
     <p className="staff-order-muted">Balance is due 7 calendar days from customer receipt or automatic receipt confirmation. Amounts come from the order snapshot; there is no manual override.</p></section>
    <section className="staff-order-card"><h2>Versions</h2><div className="staff-planning-table" role="region" aria-label="Versions" tabIndex={0}><table><thead><tr>{["Version","Template","Generated","Status",""].map(h=><th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{history.map(h=><tr key={h.contract_id}><td>v{h.version}</td><td>{h.template_name?`${h.template_name} · v${h.template_version}`:"Original fixed template"}</td><td>{when(h.generated_at)}</td><td>{pill(h.status)}</td><td>{h.contract_id===c.contract_id?"Viewing":<a href={`/admin/contracts/${h.contract_id}`}>Open</a>}</td></tr>)}</tbody></table></div></section>
   </div>
   <aside className="staff-order-column">
    <section className="staff-order-card"><h2>Contract action</h2>
     {canReplace?<>{data.templates.length?<label>Template<select value={tpl?.template_id} onChange={e=>setTemplateId(e.target.value)}>{data.templates.map(t=><option key={t.template_id} value={t.template_id}>{t.language==="en"?"English":"Tiếng Việt"} · {t.name} · v{t.active_version}</option>)}</select></label>:<p className="staff-order-alert" role="alert">No active template. Publish one before replacing.</p>}
      <button className="staff-planning-primary" disabled={busy||!tpl} onClick={replace}>Replace unsigned contract</button><p className="staff-order-muted">Uses the same approved sample and commercial snapshot. The new PDF must be saved before this version becomes Superseded; the Customer is notified.</p></>
     :<p className="staff-order-muted">{c.status==="Signed"?"Signed contracts cannot be edited or replaced.":c.status==="Ready"?"Only the current unsigned contract of a PendingContract order can be replaced.":`This version is ${c.status} and stays as an audit record.`}</p>}
     {c.has_pdf&&<a className="staff-order-outline" href={`/api/admin/orders/${o.order_id}/contracts/${c.contract_id}/pdf`} target="_blank" rel="noreferrer">Download PDF</a>}
    </section>
    <section className="staff-order-card"><h2>Contract status</h2><p>{pill(c.status)}</p><dl className="staff-order-facts"><div><dt>Ready at</dt><dd>{when(c.generated_at)}</dd></div><div><dt>Signed at</dt><dd>{when(c.signed_at)}</dd></div>{c.voided_at&&<div><dt>Voided at</dt><dd>{when(c.voided_at)}</dd></div>}<div><dt>SHA-256</dt><dd className="staff-contract-hash">{c.content_sha256}</dd></div></dl></section>
    <section className="staff-order-card"><h2>Important notes</h2><ul className="staff-template-checks"><li>✓ Immutable commercial snapshots.</li><li>✓ Contract is Ready only after the PDF is saved.</li><li>✓ Generation does not confirm the order, take a deposit or start production.</li></ul></section>
   </aside>
  </div>
 </>;
}
