import {advice,attention,day,live,money,pct,floorPct,when,type Act,type Batch,type Value} from "./shared";

function Meter({b}:{b:Batch}){return <div className="pp-meter" role="img" aria-label={`${b.ready} of ${b.target} garments ready, floor ${b.floor}`}><i style={{width:`${pct(b)}%`}}/><b style={{left:`${floorPct(b)}%`}} title={`Floor ${b.floor}`}/></div>;}
export {Meter};

export function Overview({rows,value,act,busy,open,go}:{rows:Batch[];value:Value|null;act:Act;busy:string;open:(id:string)=>void;go:()=>void}){
 const all=rows,opened=all.filter(b=>b.status==="Open"),todo=all.filter(attention).sort((a,b)=>Number(b.can_confirm)-Number(a.can_confirm));
 const committed=all.filter(live).reduce((n,b)=>n+b.ready+b.reserved,0),fill=opened.length?Math.round(opened.reduce((n,b)=>n+Math.min(1,b.ready/b.target),0)/opened.length*100):0;
 const confirmed=all.filter(b=>b.status==="Confirmed"),soon=[...opened].sort((a,b)=>a.closes_on.localeCompare(b.closes_on)).slice(0,5);
 const kpis=[
  {k:"Open batches",v:opened.length,n:`${opened.reduce((s,b)=>s+b.ready,0)} garments ready`},
  {k:"Garments in batches",v:committed,n:`${all.filter(live).length} live batches`},
  {k:"Average fill",v:`${fill}%`,n:"Ready vs target"},
  {k:"Confirmed to sew",v:confirmed.reduce((s,b)=>s+b.signed,0),n:`${confirmed.length} batches`},
 ];
 return <div className="pp-overview">
  <section className={`pp-todo${todo.length?"":" is-clear"}`} aria-label="Needs your decision">
   <h2>{todo.length?`Needs your decision · ${todo.length}`:"Nothing waiting on you"}</h2>
   {todo.map(b=><div key={b.batch_id} className="pp-todo-row">
    <button type="button" className="pp-link" onClick={()=>open(b.batch_id)}><strong>{b.name}</strong> <span>{b.fabric_color}</span></button>
    <p>{advice(b)}</p>
    <div className="pp-actions">
     {b.can_confirm&&<button type="button" className="pp-btn is-primary" disabled={!!busy} onClick={()=>act(b.batch_id,"confirm")}>Confirm run</button>}
     {b.can_extend&&<button type="button" className="pp-btn" disabled={!!busy} onClick={()=>act(b.batch_id,"extend")}>Extend</button>}
     {b.can_cancel&&b.status==="Shortfall"&&<button type="button" className="pp-btn" disabled={!!busy} onClick={()=>act(b.batch_id,"cancel")}>Cancel</button>}
    </div>
   </div>)}
  </section>
  <section className="pp-kpis" aria-label="Summary">{kpis.map(s=><div key={s.k} className="pp-kpi"><span>{s.k}</span><strong>{s.v}</strong><small>{s.n}</small></div>)}</section>
  <div className="pp-two">
   <section className="pp-panel"><header><h2>Closing soon</h2><button type="button" className="pp-link" onClick={go}>All batches →</button></header>
    {!soon.length?<p className="pp-muted">No open batch.</p>:soon.map(b=><button type="button" key={b.batch_id} className="pp-soon" onClick={()=>open(b.batch_id)}>
     <span><strong>{b.name}</strong><em>{b.fabric_color}</em></span><Meter b={b}/><small>{b.ready}/{b.target} · {when(b)}{b.closes_on?` · ${day(b.closes_on)}`:""}</small></button>)}
   </section>
   <section className="pp-panel pp-value"><header><h2>Business value</h2></header>
    {!value||!value.orders?<p className="pp-muted">Value appears once customers join a batch.</p>:<>
     <p className="pp-net" data-negative={value.net_vnd<0}><span>Net benefit</span><strong>{value.net_vnd<0?"−":""}{money(Math.abs(value.net_vnd))} VND</strong></p>
     <dl>
      <div><dt>Revenue in batches</dt><dd>{money(value.revenue_vnd)} VND</dd></div>
      <div><dt>Setup cost avoided</dt><dd>{money(value.setup_saved_vnd)} VND</dd></div>
      <div><dt>Customer savings given</dt><dd>{money(value.customer_saving_vnd)} VND</dd></div>
      <div><dt>Sewing setups avoided</dt><dd>{value.avoided_setups} · {value.labor_hours} h</dd></div>
      <div><dt>Orders grouped</dt><dd>{value.orders}</dd></div>
     </dl></>}
   </section>
  </div>
 </div>;
}
