"use client";
import {confirmDialog} from "../../../../../../packages/auth/src/confirm-dialog";
import {useCallback,useEffect,useState} from "react";
import {Batches,Drawer} from "./batches";
import {Overview} from "./overview";
import {Settings} from "./settings";
import {attention,type Batch,type Value} from "./shared";

// MFG-10 v5.0 S46 Production planning: Overview (decisions, KPIs, value), Batches (board/cards/table) and Settings.
const TABS=[["overview","Overview"],["batches","Batches"],["settings","Settings"]] as const;
type Tab=typeof TABS[number][0];

export function ProductionPlanning(){
 const[rows,setRows]=useState<Batch[]|null>(null),[value,setValue]=useState<Value|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(""),[tab,setTab]=useState<Tab>("overview"),[openId,setOpenId]=useState<string|null>(null);
 const load=useCallback(async()=>{try{const r=await fetch("/api/admin/batches",{cache:"no-store"}),b=await r.json();if(!r.ok)throw Error(b.error?.message??"Could not load batches.");setRows(b.batches);setValue(b.value);setError("");}catch(e){setError(e instanceof Error?e.message:"Could not load batches.");}},[]);
 useEffect(()=>{void load();const t=new URLSearchParams(location.search).get("tab");if(TABS.some(x=>x[0]===t))setTab(t as Tab);},[load]);
 const go=(t:Tab)=>{setTab(t);const u=new URL(location.href);u.searchParams.set("tab",t);history.replaceState(null,"",u);};
 async function act(id:string,action:"confirm"|"extend"|"cancel"){
  if(action==="cancel"&&!await confirmDialog("Cancel this batch? Customers will be asked to order alone or cancel."))return;
  setBusy(id+action);try{const r=await fetch(`/api/admin/batches/${id}`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action})}),b=await r.json();if(!r.ok)throw Error(b.error?.message??"Action failed.");await load();setError("");}catch(e){setError(e instanceof Error?e.message:"Action failed.");}finally{setBusy("");}
 }
 const todo=(rows??[]).filter(attention).length,opened=rows?.find(b=>b.batch_id===openId)??null;
 return <>
  <div className="pp-head"><h1>Production planning</h1>
   <nav className="pp-tabs" aria-label="Sections">{TABS.map(([k,t])=><button key={k} type="button" aria-current={tab===k?"page":undefined} onClick={()=>go(k)}>{t}{k==="batches"&&todo>0&&<em>{todo}</em>}</button>)}</nav></div>
  {error&&<p role="alert" className="pp-alert">{error}</p>}
  {tab==="settings"?<Settings onSaved={load}/>:!rows?<p className="pp-empty">Loading…</p>
   :tab==="overview"?<Overview rows={rows} value={value} act={act} busy={busy} open={setOpenId} go={()=>go("batches")}/>
   :<Batches rows={rows} act={act} busy={busy} open={setOpenId}/>}
  {opened&&tab!=="settings"&&<Drawer b={opened} act={act} busy={busy} close={()=>setOpenId(null)}/>}
 </>;
}
