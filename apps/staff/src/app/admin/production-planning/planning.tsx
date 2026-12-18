"use client";
import {useCallback,useEffect,useMemo,useState} from "react";

// MFG-10 v5.0 S46 Production planning: Sales Admin runs the batches (stats first, then batch cards).
type Batch={batch_id:string;sku:string;name:string;material:string|null;fabric_color:string;target:number;floor:number;maximum:number;status:string;closes_on:string;closed_on:string|null;signing_deadline:string|null;extended:boolean;
 reserved:number;ready:number;signed:number;earliest_needed_by:string|null;can_confirm:boolean;can_extend:boolean;can_cancel:boolean};
const label:Record<string,string>={Open:"Open",Shortfall:"Below floor",Signing:"Signing window",Confirmed:"Confirmed",Cancelled:"Cancelled",Completed:"Completed"};
const tone:Record<string,string>={Open:"is-open",Shortfall:"is-attention",Signing:"is-attention",Confirmed:"is-ok",Cancelled:"is-closed",Completed:"is-closed"};
const filters=[["all","All"],["open","Open"],["attention","Needs attention"],["signing","Signing"],["confirmed","Confirmed"],["closed","Closed"]] as const;
type Filter=typeof filters[number][0];
const live=(b:Batch)=>!["Cancelled","Completed"].includes(b.status);
const attention=(b:Batch)=>b.status==="Shortfall"||b.can_confirm;
const day=(d:string)=>new Date(`${d}T00:00:00`).toLocaleDateString("vi-VN");
const daysFrom=(d:string)=>Math.round((new Date(`${d}T00:00:00`).getTime()-new Date(new Date().toDateString()).getTime())/86400000);
const matches:Record<Filter,(b:Batch)=>boolean>={all:()=>true,open:b=>b.status==="Open",attention,signing:b=>b.status==="Signing",confirmed:b=>b.status==="Confirmed",closed:b=>!live(b)};

function when(b:Batch){
 if(b.status==="Open"){const n=daysFrom(b.closes_on);return n<0?"Closing date passed":n===0?"Closes today":`Closes in ${n} day${n===1?"":"s"} · ${day(b.closes_on)}`;}
 if(b.status==="Signing")return b.signing_deadline?`Sign by ${day(b.signing_deadline)}`:"Signing window";
 if(b.status==="Shortfall")return `Closed ${day(b.closes_on)} below the floor`;
 return b.closed_on?`Closed ${day(b.closed_on)}`:day(b.closes_on);
}
function advice(b:Batch){
 if(b.can_confirm)return `Signed ${b.signed} garments, above the floor of ${b.floor}. Confirm the run and buy fabric.`;
 if(b.status==="Shortfall")return b.can_extend?`Only ${b.ready} of ${b.target} ready. Extend once, or ask customers to order alone.`:`Only ${b.ready} of ${b.target} ready. Customers can order alone; cancel the batch if nobody waits.`;
 if(b.status==="Signing")return `${b.signed} of ${b.ready} ready garments signed. Confirm after the window if signed garments reach ${b.floor}.`;
 if(b.status==="Open"&&b.reserved)return `${b.reserved} garments wait for a sample approval and are not counted yet.`;
 return "";
}

export function ProductionPlanning(){
 const[rows,setRows]=useState<Batch[]|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(""),[filter,setFilter]=useState<Filter>("all"),[q,setQ]=useState("");
 const load=useCallback(async()=>{try{const r=await fetch("/api/admin/batches",{cache:"no-store"}),b=await r.json();if(!r.ok)throw Error(b.error?.message??"Could not load batches.");setRows(b.batches);setError("");}catch(e){setError(e instanceof Error?e.message:"Could not load batches.");}},[]);
 useEffect(()=>{void load();},[load]);
 async function act(id:string,action:string){
  if(action==="cancel"&&!confirm("Cancel this batch? Customers will be asked to order alone or cancel."))return;
  setBusy(id+action);try{const r=await fetch(`/api/admin/batches/${id}`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action})}),b=await r.json();if(!r.ok)throw Error(b.error?.message??"Action failed.");await load();}catch(e){setError(e instanceof Error?e.message:"Action failed.");}finally{setBusy("");}
 }
 const stats=useMemo(()=>{const all=rows??[],open=all.filter(b=>b.status==="Open"),act=all.filter(live);
  const fill=open.length?Math.round(open.reduce((s,b)=>s+Math.min(1,b.ready/b.target),0)/open.length*100):0;
  return [
   {k:"Open batches",v:open.length,note:`${open.reduce((s,b)=>s+b.ready,0)} garments ready`},
   {k:"Needs attention",v:all.filter(attention).length,note:"Below floor or ready to confirm",hot:all.some(attention)},
   {k:"Waiting for signatures",v:all.filter(b=>b.status==="Signing").reduce((s,b)=>s+b.ready-b.signed,0),note:"Garments in signing windows"},
   {k:"Confirmed to produce",v:all.filter(b=>b.status==="Confirmed").reduce((s,b)=>s+b.signed,0),note:`${all.filter(b=>b.status==="Confirmed").length} batches`},
   {k:"Average fill",v:`${fill}%`,note:"Ready vs target, open batches"},
   {k:"Active batches",v:act.length,note:`${act.reduce((s,b)=>s+b.ready+b.reserved,0)} garments registered`},
  ];},[rows]);
 const shown=(rows??[]).filter(b=>matches[filter](b)&&(!q.trim()||`${b.name} ${b.sku} ${b.fabric_color} ${b.material??""}`.toLowerCase().includes(q.trim().toLowerCase())));
 return <>
  <div className="pp-head"><div><p className="plan-eyebrow">MFG-10 · Batch production</p><h1>Production planning</h1>
   <ul className="plan-rules"><li>Closes early when ready garments reach the target</li><li>Customers sign and pay the deposit within 1 working day</li><li>Confirm the run at 70% or more signed, then buy fabric</li></ul></div></div>
  {error&&<p role="alert" className="pp-alert">{error}</p>}
  <section className="pp-stats" aria-label="Summary">{stats.map(s=><div key={s.k} className={`pp-stat${s.hot?" is-hot":""}`}><span>{s.k}</span><strong>{rows?s.v:"–"}</strong><small>{s.note}</small></div>)}</section>
  <div className="pp-toolbar"><div className="pp-tabs" role="tablist">{filters.map(([k,t])=><button key={k} type="button" role="tab" aria-selected={filter===k} className={filter===k?"is-active":""} onClick={()=>setFilter(k)}>{t}{rows&&<em>{rows.filter(matches[k]).length}</em>}</button>)}</div>
   <input type="search" placeholder="Search product, SKU or colour" value={q} onChange={e=>setQ(e.target.value)} aria-label="Search batches"/></div>
  {!rows?<p className="pp-empty">Loading…</p>:!shown.length?<p className="pp-empty">{rows.length?"No batch matches this filter.":"No batches yet. A batch opens when a customer joins one while creating an order."}</p>:
  <div className="pp-grid">{shown.map(b=>{const reg=b.ready+b.reserved,pct=Math.min(100,Math.round(b.ready/b.target*100)),floorPct=Math.round(b.floor/b.target*100),note=advice(b);
   return <article key={b.batch_id} className={`pp-card ${tone[b.status]??""}`}>
    <header><div><h2>{b.name}</h2><p>{b.sku} · {b.material??"—"} · {b.fabric_color}</p></div><span className="order-pill">{label[b.status]??b.status}</span></header>
    <div className="pp-meter" role="img" aria-label={`${b.ready} of ${b.target} garments ready, floor ${b.floor}`}><i style={{width:`${pct}%`}}/><b style={{left:`${floorPct}%`}} title={`Floor ${b.floor}`}/></div>
    <p className="pp-meter-caption"><strong>{b.ready}</strong> ready of {b.target} · floor {b.floor} · max {b.maximum}</p>
    <dl><div><dt>Waiting for sample</dt><dd>{b.reserved}</dd></div><div><dt>Signed</dt><dd>{b.signed}</dd></div><div><dt>Registered</dt><dd>{reg}</dd></div></dl>
    <p className="pp-when">{when(b)}{b.extended?" · extended":""}{b.earliest_needed_by?` · earliest needed ${day(b.earliest_needed_by)}`:""}</p>
    {note&&<p className="pp-advice">{note}</p>}
    {(b.can_confirm||b.can_extend||b.can_cancel)&&<footer>
     {b.can_confirm&&<button type="button" className="staff-planning-primary" disabled={!!busy} onClick={()=>act(b.batch_id,"confirm")}>Confirm run</button>}
     {b.can_extend&&<button type="button" className="staff-planning-secondary" disabled={!!busy} onClick={()=>act(b.batch_id,"extend")}>Extend once</button>}
     {b.can_cancel&&<button type="button" className="staff-planning-secondary" disabled={!!busy} onClick={()=>act(b.batch_id,"cancel")}>Cancel batch</button>}
    </footer>}
   </article>;})}</div>}
 </>;
}
