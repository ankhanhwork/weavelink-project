import {Icon} from "@weavelink/auth/icon";
import {useCallback,useEffect,useState} from "react";
import {day} from "./shared";

type Rules={targets:number[];floorPercent:number;openDays:number;extensionWorkdays:number;signingWorkdays:number;sampleResponseWorkdays:number;maxSewingDays:number;minOrders:number;customerSharePct:number;setupCostVnd:number;cuttingCostVnd:number;coordinationCostVnd:number;fabricSavingPct:number};
type Holiday={date:string;label:string};
type Capacity={id:string;type:string;material:string;daily:number;finishing:number};
type Data={version:number;rules:Rules&{holidays:string[]};holidays:Holiday[];capacity:Capacity[]};

const FIELDS:[keyof Omit<Rules,"targets">,string,string,number,number][]=[
 ["floorPercent","Minimum to run","%",1,100],["openDays","Open for","days",1,30],["signingWorkdays","Signing window","working days",1,5],
 ["extensionWorkdays","Extension","working days",1,15],["sampleResponseWorkdays","Sample response","working days",1,5],["maxSewingDays","Longest sewing run","days",1,14],
 ["minOrders","Minimum orders","orders",1,20],["customerSharePct","Customer keeps","% of price gap",0,100]];
const COSTS:[keyof Omit<Rules,"targets">,string,string,number,number][]=[["setupCostVnd","Sewing setup","VND",0,1e8],["cuttingCostVnd","Cutting","VND",0,1e8],["coordinationCostVnd","Coordination","VND per batch",0,1e8],["fabricSavingPct","Fabric lot saving","% of unit cost",0,50]];
const post=async(body:unknown)=>{const r=await fetch("/api/admin/batch-settings",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)}),b=await r.json();if(!r.ok)throw Error(b.error?.message??"Could not save.");return b;};
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);

export function Settings({onSaved}:{onSaved:()=>void}){
 const[data,setData]=useState<Data|null>(null),[rules,setRules]=useState<Rules|null>(null),[holidays,setHolidays]=useState<Holiday[]>([]),[cap,setCap]=useState<Record<string,{daily:number;finishing:number}>>({});
 const[size,setSize]=useState(""),[date,setDate]=useState(""),[label,setLabel]=useState(""),[msg,setMsg]=useState(""),[err,setErr]=useState(""),[busy,setBusy]=useState(false);
 const load=useCallback(async()=>{try{const r=await fetch("/api/admin/batch-settings",{cache:"no-store"}),b=await r.json();if(!r.ok)throw Error(b.error?.message??"Could not load settings.");
  const{holidays:_h,...rest}=b.rules;setData(b);setRules(rest);setHolidays(b.holidays);setCap(Object.fromEntries(b.capacity.map((c:Capacity)=>[c.id,{daily:c.daily,finishing:c.finishing}])));setErr("");}catch(e){setErr(e instanceof Error?e.message:"Could not load settings.");}},[]);
 useEffect(()=>{void load();},[load]);
 if(!data||!rules)return <p className={err?"pp-alert":"pp-empty"} role={err?"alert":undefined}>{err||"Loading…"}</p>;
 const{holidays:_x,...saved}=data.rules,dirty=!same(saved,rules)||!same(data.holidays,holidays);
 const run=async(fn:()=>Promise<unknown>,ok:string)=>{setBusy(true);setMsg("");setErr("");try{await fn();await load();onSaved();setMsg(ok);}catch(e){setErr(e instanceof Error?e.message:"Could not save.");}finally{setBusy(false);}};
 const saveRules=()=>run(()=>post({kind:"rules",expected_version:data.version,rules:{targets:rules.targets,floor_percent:rules.floorPercent,open_days:rules.openDays,extension_workdays:rules.extensionWorkdays,signing_workdays:rules.signingWorkdays,sample_response_workdays:rules.sampleResponseWorkdays,max_sewing_days:rules.maxSewingDays,min_orders:rules.minOrders,customer_share_pct:rules.customerSharePct,setup_cost_vnd:rules.setupCostVnd,cutting_cost_vnd:rules.cuttingCostVnd,coordination_cost_vnd:rules.coordinationCostVnd,fabric_saving_pct:rules.fabricSavingPct},holidays}),"Settings saved.");
 const addSize=()=>{const n=Number(size);if(Number.isSafeInteger(n)&&n>10&&n<=300&&!rules.targets.includes(n)&&rules.targets.length<6){setRules({...rules,targets:[...rules.targets,n].sort((a,b)=>a-b)});setSize("");}};
 const addHoliday=()=>{if(date&&!holidays.some(h=>h.date===date)){setHolidays([...holidays,{date,label:label.trim()||"Day off"}].sort((a,b)=>a.date.localeCompare(b.date)));setDate("");setLabel("");}};
 const todayIso=new Date().toISOString().slice(0,10);
 return <div className="pp-settings">
  {err&&<p role="alert" className="pp-alert">{err}</p>}{msg&&<p role="status" className="pp-ok">{msg}</p>}
  <div className="pp-two">
   <section className="pp-panel"><header><h2>Batch rules</h2></header>
    <div className="pp-field"><span>Batch sizes</span>
     <div className="pp-tags">{rules.targets.map(t=><span key={t} className="pp-tag">{t}<button type="button" aria-label={`Remove ${t}`} disabled={rules.targets.length<2} onClick={()=>setRules({...rules,targets:rules.targets.filter(x=>x!==t)})}><Icon name="close" /></button></span>)}
      <input type="number" min={11} max={300} placeholder="Add size" value={size} onChange={e=>setSize(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")addSize();}} aria-label="New batch size"/><button type="button" className="pp-btn" onClick={addSize}>Add</button></div>
     <small>Each size must be between 11 and 300 garments.</small><small>{`Minimum to run: ${rules.targets.map(t=>`${t} → ${Math.ceil(t*rules.floorPercent/100)}`).join(" · ")}`}</small></div>
    <div className="pp-fields">{FIELDS.map(([k,t,unit,lo,hi])=><label key={k} className="pp-field"><span>{t}</span><div className="pp-unit"><input type="number" min={lo} max={hi} value={rules[k]} onChange={e=>setRules({...rules,[k]:Number(e.target.value)})}/><em>{unit}</em></div></label>)}</div>
   </section>
   <div className="pp-stack">
   <section className="pp-panel"><header><h2>Dony costs</h2></header>
    <div className="pp-fields">{COSTS.map(([k,t,unit,lo,hi])=><label key={k} className="pp-field"><span>{t}</span><div className="pp-unit"><input type="number" min={lo} max={hi} step={k==="fabricSavingPct"?0.5:1000} style={{width:k==="fabricSavingPct"?"4.5rem":"7rem"}} value={rules[k]} onChange={e=>setRules({...rules,[k]:Number(e.target.value)})}/><em>{unit}</em></div></label>)}</div>
    <small className="pp-muted">Estimates for the Business value figures. Replace them with measured values.</small>
   </section>
   <section className="pp-panel"><header><h2>Days off</h2><span className="pp-muted">{holidays.length}</span></header>
    <div className="pp-addrow"><input type="date" value={date} onChange={e=>setDate(e.target.value)} aria-label="Date"/><input type="text" maxLength={80} placeholder="Reason (optional)" value={label} onChange={e=>setLabel(e.target.value)} aria-label="Reason"/><button type="button" className="pp-btn" onClick={addHoliday}>Add</button></div>
    {!holidays.length?<p className="pp-muted">Weekends are always days off. Add public holidays here.</p>:<ul className="pp-holidays">{holidays.map(h=><li key={h.date} className={h.date<todayIso?"is-past":""}><span><strong>{day(h.date)}</strong> {h.label}</span><button type="button" aria-label={`Remove ${h.date}`} onClick={()=>setHolidays(holidays.filter(x=>x.date!==h.date))}><Icon name="close" /></button></li>)}</ul>}
   </section>
   </div>
  </div>
  <section className="pp-panel"><header><h2>Capacity</h2></header>
   <div className="pp-tablewrap"><table className="pp-table"><thead><tr><th>Garment</th><th>Fabric</th><th>Output per day</th><th>Finishing days</th><th>Largest batch</th><th/></tr></thead><tbody>
    {data.capacity.map(c=>{const v=cap[c.id]??{daily:c.daily,finishing:c.finishing},changed=v.daily!==c.daily||v.finishing!==c.finishing,ok=Number.isSafeInteger(v.daily)&&v.daily>=1&&Number.isSafeInteger(v.finishing)&&v.finishing>=0;
     return <tr key={c.id}><td><strong>{c.type}</strong></td><td>{c.material}</td>
      <td><input type="number" min={1} value={v.daily} onChange={e=>setCap({...cap,[c.id]:{...v,daily:Number(e.target.value)}})} aria-label={`${c.type} ${c.material} output per day`}/></td>
      <td><input type="number" min={0} max={30} value={v.finishing} onChange={e=>setCap({...cap,[c.id]:{...v,finishing:Number(e.target.value)}})} aria-label={`${c.type} ${c.material} finishing days`}/></td>
      <td>{v.daily*rules.maxSewingDays}</td>
      <td>{changed&&<button type="button" className="pp-btn is-primary" disabled={busy||!ok} onClick={()=>run(()=>post({kind:"capacity",profile_id:c.id,daily:v.daily,finishing:v.finishing}),"Capacity saved.")}>Save</button>}</td></tr>;})}
   </tbody></table></div>
  </section>
  {dirty&&<div className="pp-savebar" role="region" aria-label="Unsaved changes"><span>Unsaved changes</span><button type="button" className="pp-btn" disabled={busy} onClick={()=>{const{holidays:_y,...r}=data.rules;setRules(r);setHolidays(data.holidays);}}>Discard</button><button type="button" className="pp-btn is-primary" disabled={busy} onClick={saveRules}>Save settings</button></div>}
 </div>;
}
