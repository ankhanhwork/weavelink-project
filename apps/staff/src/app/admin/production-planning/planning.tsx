"use client";
import {useRouter} from "next/navigation";
import {useEffect,useState} from "react";
import {Batches} from "./batches";
import {Overview} from "./overview";
import {Settings} from "./settings";
import {attention} from "./shared";
import {useBatches} from "./use-batches";

// MFG-10 v5.0 S46 Production planning: Overview (decisions, KPIs, value), Batches (board/list) and Settings.
const TABS=[["overview","Overview"],["batches","Batches"],["settings","Settings"]] as const;
type Tab=typeof TABS[number][0];

export function ProductionPlanning(){
 const{rows,value,error,busy,load,act}=useBatches(),router=useRouter();
 const[tab,setTab]=useState<Tab>("overview"),[view,setView]=useState<"board"|"list">("board");
 useEffect(()=>{const p=new URLSearchParams(location.search),t=p.get("tab");if(TABS.some(x=>x[0]===t))setTab(t as Tab);if(p.get("view")==="list")setView("list");},[]);
 const remember=(key:string,v:string)=>{const u=new URL(location.href);u.searchParams.set(key,v);history.replaceState(null,"",u);};
 const open=(id:string)=>router.push(`/admin/production-planning/batch/${id}`);
 const todo=(rows??[]).filter(attention).length;
 const loading=<p className="pp-empty">Loading…</p>;
 return <>
  <header className="pp-head">
   <div><p className="pp-crumbs">Sales / <b>Production planning</b></p><h1>Production planning</h1></div>
   <nav className="pp-tabs" aria-label="Sections">{TABS.map(([k,t])=><button key={k} type="button" aria-current={tab===k?"page":undefined} onClick={()=>{setTab(k);remember("tab",k);}}>{t}{k==="batches"&&todo>0&&<em>{todo}</em>}</button>)}</nav>
  </header>
  {error&&<p role="alert" className="pp-alert">{error}</p>}
  {tab==="batches"&&<div className="sales-pipeline pp-shell">{rows?<Batches rows={rows} open={open} view={view} setView={v=>{setView(v);remember("view",v);}}/>:loading}</div>}
  {tab==="settings"?<Settings onSaved={load}/>:tab==="overview"&&(rows?<Overview rows={rows} value={value} act={act} busy={busy} open={open} go={()=>{setTab("batches");remember("tab","batches");}}/>:loading)}
 </>;
}
