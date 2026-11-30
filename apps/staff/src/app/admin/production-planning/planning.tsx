"use client";
import {useEffect,useState} from "react";
import {UnsavedGuard} from "@weavelink/auth/unsaved-guard";
import { StatusBadge } from "../../staff-status-badge";
type Risk={reason:"FinishAfterDue"|"StartMissed";earliest_finish:string;due_date:string}|null;
type Econ={avoided_setups:number;gross_vnd:number;coordination_vnd:number;incentives_vnd:number;net_vnd:number;avoided_labor_hours:number};
type Order={order_id:string;order_number:string;version:number;status:string;flexible:boolean;incentive_vnd:number;quantity:number;product:string;buyer:string;production_type_key:string|null;material:string|null;daily_output_capacity:number|null;due_date:string|null;readiness_day_1:string|null;last_waiting_date:string|null;wait_end_exclusive_at:string|null;active_batch:string|null;individual_plan_id:string|null;plan_status:string|null;warning_date:string|null;booked_start:string|null;booked_finish:string|null;risk:Risk;notices:{kind:string;sent_at:string}[]};
type Member={order_id:string;order_number:string;active:boolean;quantity:number;flexible:boolean;incentive_vnd:number;due_date:string;started_at:string|null;released_at:string|null};
type Run={batch_id:string;kind:string;status:string;version:number;start:string;planned_completion:string;total_quantity:number;required_workdays:number;daily_capacity:number;production_type_key:string;material:string;risk:Risk;members:Member[];economics:Econ};
type Group={profile_id:string;order_ids:string[];start:string;quantity:number;finish_date:string;workday_span:number;required_workdays:number;estimated_production_workdays:number;economics:Econ};
type Addition={batch_id:string;order_id:string;finish_date:string;workday_span:number;economics:Econ};
type Board={today:string;notice_setting:{version:number;warning_lead_workdays:number;saved_at:string}|null;orders:Order[];runs:Run[];recommendations:{additions:Addition[];groups:Group[];excluded:{order_id:string;reason:string}[];standard_individual:string[];approval_required:string[]};programme:{gross_vnd:number;coordination_vnd:number;incentives_vnd:number;net_vnd:number}};
type Pick={kind:"group";group:Group}|{kind:"addition";addition:Addition}|{kind:"run";run:Run}|null;
const vnd=(n:number)=>`${n<0?"−":""}${Math.abs(n).toLocaleString("vi-VN")} VND`;
const day=(d:string|null)=>d?new Date(`${d}T00:00:00+07:00`).toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}):"—";
// S46 §4: read-only late-risk note for an approved plan that has not started; it never moves dates or members.
const riskNote=(r:Risk)=>r&&<p className="plan-risk" role="note"><strong>Late risk</strong><span>{r.reason==="StartMissed"?"Scheduled start has passed":"May miss the committed date"}</span><span><span>Earliest finish</span> {day(r.earliest_finish)}</span><span><span>Committed</span> {day(r.due_date)}</span></p>;
const words=(s:string)=>s.replace(/([a-z])([A-Z])/g,"$1 $2");
const left=(iso:string|null)=>{if(!iso)return "—";const ms=new Date(iso).getTime()-Date.now();if(ms<=0)return "Expired";const h=Math.floor(ms/3600000);return `${Math.floor(h/24)}d ${String(h%24).padStart(2,"0")}h`;};

export function ProductionPlanning(){
 const[data,setData]=useState<Board|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false),[refresh,setRefresh]=useState(0),[pick,setPick]=useState<Pick>(null),[lead,setLead]=useState("");
 useEffect(()=>{setError("");fetch("/api/admin/production-planning",{cache:"no-store"}).then(async r=>{const b=await r.json();if(!r.ok)throw Error(`${b.error.code}: ${b.error.message}`);setData(b);}).catch(e=>setError(e.message));},[refresh]);
 async function act(body:Record<string,unknown>){setBusy(true);setError("");try{const r=await fetch("/api/admin/production-planning",{method:"POST",headers:{"content-type":"application/json","Idempotency-Key":crypto.randomUUID()},body:JSON.stringify(body)}),b=await r.json();if(!r.ok)throw Error(`${b.error.code}: ${b.error.message}`);setPick(null);setRefresh(x=>x+1);}catch(e){setError(e instanceof Error?e.message:"Planning action failed.");}finally{setBusy(false);}}
 if(!data)return <p role={error?"alert":"status"}>{error||"Loading production planning…"}</p>;
 const byId=(id:string)=>data.orders.find(o=>o.order_id===id)!,runOf=(id:string)=>data.runs.find(r=>r.batch_id===id)!;
 const ready=data.orders.filter(o=>o.status==="Confirmed"&&!o.active_batch&&!o.individual_plan_id),waiting=data.orders.filter(o=>o.flexible&&o.status==="Confirmed"&&!o.active_batch);
 const atRisk=data.runs.filter(r=>r.risk).length+data.orders.filter(o=>o.risk).length;
 const versions=(ids:string[])=>Object.fromEntries(ids.map(id=>[id,byId(id).version]));
 const orderLine=(o:Order)=><li key={o.order_id}><a href={`/admin/orders/${o.order_id}`}>{o.order_number}</a><span className="plan-order-buyer">{o.buyer}</span><span className="plan-order-qty">{`${o.quantity} pcs`}</span><span className={`plan-tag${o.flexible?" is-flex":""}`}>{o.flexible?"Flexible":"Standard"}</span><span className="plan-order-due"><span>Due</span> {day(o.due_date)}</span></li>;
 // A second click on the selected card clears the selection (radios cannot be unticked natively).
 const option=(key:string,checked:boolean,onPick:()=>void,aria:string,kicker:React.ReactNode,title:string,facts:[string,string|number][],orders:Order[])=><label key={key} className={`plan-option${checked?" is-selected":""}`}><input type="radio" name="pick" aria-label={aria} checked={checked} onChange={onPick} onClick={()=>{if(checked)setPick(null);}}/><div className="plan-option-head"><span className="plan-kicker">{kicker}</span><strong>{title}</strong></div><p className="plan-facts">{facts.map(([k,v])=><span key={k}><span>{k}</span>{v!==""&&<b>{v}</b>}</span>)}</p><ul className="plan-orders">{orders.map(orderLine)}</ul></label>;
 const panel=(()=>{if(!pick)return null;
  if(pick.kind==="group"){const g=pick.group,cap=byId(g.order_ids[0]).daily_output_capacity!;return {title:`New flexible sewing group · ${g.order_ids.length} orders · ${g.quantity} garments`,rows:[["Quantity (Q)",`${g.quantity} garments`],["Capacity (C)",`${cap} garments / working day`],["Quantity estimate",`${g.required_workdays} working days`],["Production estimate",`${g.estimated_production_workdays} working days`],["Sewing window",`${day(g.start)} – ${day(g.finish_date)}`]],econ:g.economics,
   actions:<button className="staff-planning-primary" disabled={busy} onClick={()=>act({action:"schedule",kind:"NewSewingGroup",order_versions:versions(g.order_ids),start_date:g.start})}>Approve schedule</button>};}
  if(pick.kind==="addition"){const a=pick.addition,r=runOf(a.batch_id),o=byId(a.order_id);return {title:`Add ${o.order_number} to the ${r.status} run`,rows:[["Run quantity after addition",`${r.total_quantity+o.quantity} garments`],["Capacity (C)",`${r.daily_capacity} garments / working day`],["Firm start",day(r.start)],["Sewing finish",`${day(a.finish_date)} (${a.workday_span} working days)`],["Order commitment",`${day(o.due_date)} · ${o.flexible?"flexible":"standard, no discount"}`]],econ:a.economics,
   actions:<button className="staff-planning-primary" disabled={busy} onClick={()=>act({action:"add",batch_id:r.batch_id,expected_version:r.version,order_id:o.order_id,expected_order_version:o.version})}>Add to run</button>};}
  const r=pick.run;return {title:`${r.kind==="BaseRun"?"Base run":"Sewing group"} · ${r.status}`,rows:[["Quantity (Q)",`${r.total_quantity} garments`],["Capacity snapshot (C)",`${r.daily_capacity} garments / working day`],["Quantity estimate",`${r.required_workdays} working days`],["Schedule",`${day(r.start)} – ${day(r.planned_completion)}`],["Members",r.members.filter(m=>m.active).map(m=>m.order_number).join(", ")||"None"]],econ:r.economics,
   actions:<><button className="staff-planning-secondary" disabled={busy||r.status!=="ScheduledOpen"} onClick={()=>act({action:"lock",batch_id:r.batch_id,expected_version:r.version})}>Lock membership</button><button className="staff-planning-secondary" disabled={busy||r.status!=="Locked"} onClick={()=>act({action:"start",batch_id:r.batch_id,expected_version:r.version})}>Start production</button>{r.status==="InProduction"&&<button className="staff-planning-secondary" disabled={busy} onClick={()=>act({action:"complete",batch_id:r.batch_id,expected_version:r.version})}>Mark run completed</button>}</>};})();
 return <>
  <div className="staff-order-head"><div><p className="plan-eyebrow">Scheduling rules</p><h1>Production planning</h1><ul className="plan-rules"><li>Wait 7 working days</li><li>Production 8–14 working days</li><li>Max readiness day 21</li><li>Standard orders: 7 calendar days from verified deposit</li></ul></div><button className="staff-order-outline" disabled={busy} onClick={()=>setRefresh(x=>x+1)}>↻ Refresh recommendations</button></div>
  {error&&<p role="alert" className="staff-order-alert">{error}</p>}
  {atRisk>0&&<p role="alert" className="plan-risk-banner"><strong>{atRisk}</strong> <span>approved plans are at risk of running late. Review them before starting production.</span></p>}
  <div className="plan-stats">
   <div><span>Recommendations</span><strong>{data.recommendations.additions.length+data.recommendations.groups.length}</strong><small>Reserve no capacity</small></div>
   <div><span>Production runs</span><strong>{data.runs.length}</strong><small><b>{data.runs.filter(r=>r.status==="InProduction").length}</b> <span>in production</span></small></div>
   <div><span>Ready orders</span><strong>{ready.length}</strong><small>Confirmed, no plan yet</small></div>
   <div className={data.recommendations.approval_required.length?"is-alert":""}><span>Waiting for plan</span><strong>{waiting.length}</strong><small><b>{data.recommendations.approval_required.length}</b> <span>need Admin approval</span></small></div>
  </div>
  <div className="staff-planning-layout">
   <div className="staff-order-column">
    <section className="staff-order-card"><h2>Recommended sewing groups</h2><p className="staff-order-muted">Existing open runs first, then new flexible groups. Same garment type and material; artwork and decoration stay separate. Recommendations reserve no capacity.</p>
     {data.recommendations.additions.length+data.recommendations.groups.length===0&&<p className="plan-empty" role="status">No feasible recommendation right now. Exclusions and waiting orders are listed below.</p>}
     <div className="plan-options">
      {data.recommendations.additions.map(a=>{const o=byId(a.order_id),r=runOf(a.batch_id);return option(a.batch_id+a.order_id,pick?.kind==="addition"&&pick.addition===a,()=>setPick({kind:"addition",addition:a}),`Select adding ${o.order_number} to run`,"Join existing run",`${words(r.status)} run · ${r.production_type_key} · ${r.material}`,[["Start",day(r.start)],["Finish",day(a.finish_date)],["Working days",a.workday_span]],[o]);})}
      {data.recommendations.groups.map((g,i)=>option("g"+i,pick?.kind==="group"&&pick.group===g,()=>setPick({kind:"group",group:g}),`Select group ${i+1}`,<><span>New sewing group</span> {i+1}</>,`${g.order_ids.length} orders · ${g.quantity} garments`,[["Start",day(g.start)],["Finish",day(g.finish_date)],["Working days",g.estimated_production_workdays],["Subject to decoration review",""]],g.order_ids.map(byId)))}
     </div>
    </section>
    <section className="staff-order-card"><h2>Production runs</h2><ol className="plan-flow" aria-label="Run lifecycle">{["Scheduled open","Locked","In production","Completed"].map(s=><li key={s}>{s}</li>)}</ol><p className="staff-order-muted">Scheduling and locking keep orders Confirmed; only Start production changes them.</p>
     {!data.runs.length&&<p className="plan-empty">No runs approved yet.</p>}
     <div className="plan-runs">{data.runs.map(r=>{const active=r.members.filter(m=>m.active),released=r.members.filter(m=>!m.active),checked=pick?.kind==="run"&&pick.run.batch_id===r.batch_id;return <label key={r.batch_id} className={`plan-option plan-run${checked?" is-selected":""}`}><input type="radio" name="pick" aria-label={`Select run ${r.batch_id.slice(0,8)}`} checked={checked} onClick={()=>{if(checked)setPick(null);}} onChange={()=>setPick({kind:"run",run:r})}/>
      <div className="plan-option-head"><span className="plan-kicker">{r.kind==="BaseRun"?"Base run":"Sewing group"}</span><StatusBadge status={r.status}/></div>
      <dl className="plan-run-facts"><div><dt>Garment</dt><dd>{r.production_type_key} · {r.material}</dd></div><div><dt>Quantity</dt><dd>{`${r.total_quantity} pcs`}</dd></div><div><dt>Schedule</dt><dd>{day(r.start)} – {day(r.planned_completion)}</dd></div></dl>{riskNote(r.risk)}
      <div className="plan-members">{active.map(m=><a key={m.order_id} className="plan-chip" href={`/admin/orders/${m.order_id}`}>{m.order_number}</a>)}{!active.length&&<small>No active members</small>}{released.length>0&&<small><span>Released:</span> {released.map(m=>m.order_number).join(", ")}</small>}</div></label>;})}</div>
    </section>
    <section className="staff-order-card"><h2>Ready orders</h2><p className="staff-order-muted">Confirmed orders without a plan. A base run may start with one order on a firm schedule and accept compatible orders while ScheduledOpen.</p>
     {!ready.length&&<p className="plan-empty">No ready orders.</p>}
     <ul className="plan-orders plan-ready">{ready.map(o=><li key={o.order_id}><a href={`/admin/orders/${o.order_id}`}>{o.order_number}</a><span className="plan-order-buyer">{o.buyer}<small>{o.production_type_key??"—"} · {o.material??"—"}</small></span><span className="plan-order-qty">{`${o.quantity} pcs`}</span><span className={`plan-tag${o.flexible?" is-flex":""}`}>{o.flexible?"Flexible":"Standard"}</span><span className="plan-order-due"><span>Due</span> {day(o.due_date)}</span>
      <span className="plan-row-action">{o.daily_output_capacity?<button className="staff-planning-link" disabled={busy} onClick={()=>act({action:"schedule",kind:"BaseRun",order_versions:{[o.order_id]:o.version},start_date:data.today})}>Schedule base run</button>:<small>{data.recommendations.excluded.find(e=>e.order_id===o.order_id)?.reason}</small>}</span></li>)}</ul>
    </section>
   </div>
   <aside className="staff-order-column">
    {panel?<><section className="staff-planning-dark"><h2>Selected estimate</h2><p>{panel.title}</p><dl>{panel.rows.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl><small>Subject to separate printing/embroidery review.</small></section>
     <section className="staff-planning-dark"><h2>Economic impact (model)</h2><p>Estimates are not real profit.</p><dl><div><dt>Avoided setup cost</dt><dd>{vnd(panel.econ.gross_vnd)}</dd></div><div><dt>Coordination cost (once)</dt><dd>{vnd(panel.econ.coordination_vnd)}</dd></div><div><dt>Incentives</dt><dd>{vnd(panel.econ.incentives_vnd)}</dd></div><div className={panel.econ.net_vnd<0?"is-negative":"is-positive"}><dt>Net impact</dt><dd>{vnd(panel.econ.net_vnd)}</dd></div><div><dt>Avoided labor</dt><dd>{panel.econ.avoided_labor_hours} person-hours</dd></div></dl></section>
     <div className="staff-planning-actions">{panel.actions}</div></>:<section className="staff-order-card"><h2>Select a recommendation or run</h2><p className="staff-order-muted">The estimate, economics and the allowed Approve, Lock and Start actions appear here.</p></section>}
    <p className="staff-planning-note">Admin approval required. Orders remain Confirmed until a human starts production.</p>
    <section className="staff-order-card"><h2>Advance warning</h2><p className="staff-order-muted">Working days before the last waiting date to warn Sales Admin about a flexible order without an approved plan. The expiry notice is sent separately. Notices never approve or start production.</p>
     <UnsavedGuard dirty={!!lead&&Number(lead)!==data.notice_setting?.warning_lead_workdays}/>
     <form className="staff-planning-lead" onSubmit={e=>{e.preventDefault();act({action:"save_warning_lead",warning_lead_workdays:Number(lead),expected_version:data.notice_setting?.version??0});setLead("");}}>
      <label>Warning lead (working days)<input type="number" min={1} max={6} step={1} required value={lead} placeholder={data.notice_setting?String(data.notice_setting.warning_lead_workdays):"1–6"} onChange={e=>setLead(e.target.value)}/></label>
      <button className="staff-planning-secondary" disabled={busy||!lead}>Save</button>
     </form>
     <p className="staff-order-muted" role="status">{data.notice_setting?`Saved: ${data.notice_setting.warning_lead_workdays} working days · version ${data.notice_setting.version} · ${new Date(data.notice_setting.saved_at).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})}`:"Not set — advance warnings are off until saved. Expiry notices still run."}</p>
    </section>
    <section className="staff-planning-dark"><h2>Programme (modeled)</h2><p>Runs and individual plans that reached production.</p><dl><div><dt>Gross</dt><dd>{vnd(data.programme.gross_vnd)}</dd></div><div><dt>Coordination</dt><dd>{vnd(data.programme.coordination_vnd)}</dd></div><div><dt>Incentives</dt><dd>{vnd(data.programme.incentives_vnd)}</dd></div><div className={data.programme.net_vnd<0?"is-negative":"is-positive"}><dt>Modeled net</dt><dd>{vnd(data.programme.net_vnd)}</dd></div></dl></section>
   </aside>
  </div>
  <section className="staff-order-card staff-planning-waiting"><h2>Orders waiting for individual plan</h2><p className="staff-order-muted">Expired waiting requires Admin approval of an individual plan; no automatic conversion or start. Discount and original deadline are retained.</p>
   {!waiting.length&&<p className="plan-empty">No flexible orders waiting.</p>}
   <div className="plan-runs plan-waiting">{waiting.map(o=>{const expired=data.recommendations.approval_required.includes(o.order_id);return <article key={o.order_id} className={`plan-option plan-wait${expired?" is-expired":""}`}>
    <div className="plan-option-head"><a href={`/admin/orders/${o.order_id}`}>{o.order_number}</a>{expired&&<span className="status-badge tone-bad">Approval required</span>}<strong>{o.buyer}</strong></div>
    <p className="plan-facts"><span>{o.production_type_key??"—"} · {o.material??"—"}</span><span>{`${o.quantity} pcs`}</span></p>
    <dl className="plan-run-facts"><div><dt>Warning date</dt><dd>{day(o.warning_date)}</dd></div><div><dt>Wait ends</dt><dd className="plan-wait-end">{day(o.last_waiting_date)}</dd></div><div><dt>Time left</dt><dd>{left(o.wait_end_exclusive_at)}</dd></div><div><dt>Max due</dt><dd>{day(o.due_date)}</dd></div>{o.booked_start&&<div><dt>Booked sewing</dt><dd>{day(o.booked_start)} – {day(o.booked_finish)}</dd></div>}</dl>{riskNote(o.risk)}
    <ul className="plan-notices">{o.notices.map(n=><li key={n.kind}>{n.kind==="WaitingExpired"?"Expiry notice":"Advance warning"} sent {new Date(n.sent_at).toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})}</li>)}{!o.notices.length&&<li>No notices sent</li>}</ul>
    {o.plan_status==="Approved"?<button className="staff-planning-primary" disabled={busy} onClick={()=>act({action:"start_individual",order_id:o.order_id,expected_order_version:o.version})}>Start individual production</button>:<button className="staff-planning-primary" disabled={busy} onClick={()=>act({action:"approve_individual",order_id:o.order_id,expected_order_version:o.version})}>Approve individual plan</button>}</article>;})}</div>
  </section>
 </>;
}
