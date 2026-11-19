"use client";
import {useEffect,useRef,useState} from "react";
import type {ReactNode} from "react";
type Candidate={product_id:string;name:string;branch:string;sku?:string};
type Fact={product_id:string;product_version:number;branch:string;facts:{name:string;min_order_quantity:number;max_units_per_order:number;tiers:{from:number;to:number|null;unit_price_vnd:number}[];materials:{label:string;surcharge_vnd:number;profile:Record<string,unknown>|null}[];print_methods:{option:string;surcharge_vnd:number;method:Record<string,unknown>|null}[]}};
type Answer={answer:string;candidate_product_ids:string[];products:Fact[]};
export function Copilot({products,anchor,children}:{products:Candidate[];anchor?:Candidate;children?:(state:{selecting:boolean;selected:string[];toggle:(p:Candidate)=>void;disabled:(p:Candidate)=>boolean})=>ReactNode}) {
  const [selecting,setSelecting]=useState(false),[selected,setSelected]=useState<string[]>(anchor?[anchor.product_id]:[]),[catalog,setCatalog]=useState<Candidate[]>(products),[mode,setMode]=useState<"compare"|"advisory">("compare"),[question,setQuestion]=useState(""),[limit,setLimit]=useState(4),[answer,setAnswer]=useState<Answer>(),[error,setError]=useState(""),[busy,setBusy]=useState(false),[member,setMember]=useState(false),[opened,setOpened]=useState(false),[asked,setAsked]=useState("");
  const dialog=useRef<HTMLDialogElement>(null),abort=useRef<AbortController|null>(null),firstQuestion=useRef<HTMLInputElement>(null);
  const [returnTo,setReturnTo]=useState("/catalog");
  useEffect(()=>{setCatalog(c=>[...new Map([...c,...products].map(p=>[p.product_id,p])).values()]);},[products]);
  useEffect(()=>{
    const c=new AbortController();fetch("/api/auth/session",{signal:c.signal,cache:"no-store"}).then(r=>setMember(r.ok)).catch(()=>setMember(false));
    setReturnTo(window.location.pathname+window.location.search+window.location.hash);
    const hash=new URLSearchParams(window.location.hash.slice(1)),ids=hash.get("compare")?.split(",").filter(x=>/^[a-f0-9-]{36}$/i.test(x))??[];
    if(ids.length&&ids.length<=4&&(!anchor||ids.includes(anchor.product_id))){setSelected(ids);setSelecting(true);}
    if(hash.get("advisory")==="1"){setMode("advisory");setOpened(true);}
    if(anchor||ids.length)fetch("/api/catalog?page_size=100",{signal:c.signal,cache:"no-store"}).then(async r=>{if(!r.ok)throw new Error("Candidates unavailable.");return r.json();}).then(b=>setCatalog(b.products)).catch(()=>{});
    return()=>{c.abort();abort.current?.abort();};
  },[anchor?.product_id]);
  useEffect(()=>{if(opened&&!dialog.current?.open)dialog.current?.showModal();if(!opened&&dialog.current?.open)dialog.current?.close();},[opened]);
  const branch=catalog.find(p=>p.product_id===selected[0])?.branch??anchor?.branch;
  const disabled=(p:Candidate)=>p.product_id===anchor?.product_id||(!selected.includes(p.product_id)&&((!!branch&&p.branch!==branch)||selected.length>=4));
  function choose(ids:string[]){setSelected(ids);setAnswer(undefined);abort.current?.abort();setBusy(false);const url=new URL(window.location.href);url.hash=ids.length?new URLSearchParams({compare:ids.join(",")}).toString():"";window.history.replaceState(null,"",url);setReturnTo(url.pathname+url.search+url.hash);}
  const toggle=(p:Candidate)=>{if(disabled(p))return;choose(selected.includes(p.product_id)?selected.filter(id=>id!==p.product_id):[...selected,p.product_id]);};
  async function send(followup=false){
    if(busy)return;abort.current?.abort();const c=new AbortController();abort.current=c;setBusy(true);setError("");setAnswer(undefined);
    setAsked(followup||mode==="advisory"?question:"");
    try{const r=await fetch("/api/catalog/copilot",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode,...(mode==="compare"?{product_ids:selected}:{candidate_limit:limit}),question:followup||mode==="advisory"?question:""}),signal:c.signal});const b=await r.json();if(r.status===401)setMember(false);if(!r.ok)throw new Error(`${b.error.code}: ${b.error.message}`);setAnswer(b);if(followup)setQuestion("");}
    catch(e){if((e as Error).name!=="AbortError")setError(e instanceof Error?e.message:"AI unavailable.");}finally{if(abort.current===c)setBusy(false);}
  }
  function open(next:"compare"|"advisory"){setMode(next);setAnswer(undefined);setError("");setOpened(true);const url=new URL(window.location.href);const h=new URLSearchParams(url.hash.slice(1));if(next==="advisory")h.set("advisory","1");else h.delete("advisory");url.hash=h.toString();window.history.replaceState(null,"",url);setReturnTo(url.pathname+url.search+url.hash);}
  return <><div className="compare-toolbar"><button type="button" className={selecting?"is-active":""} onClick={()=>setSelecting(!selecting)}><span aria-hidden="true">✦</span> {selecting?"Exit compare mode":"Compare with AI"}</button><button type="button" onClick={()=>open("advisory")}>Ask AI Copilot</button></div>
    {selecting&&<p className="compare-banner" role="status"><strong>Compare mode on.</strong> Tick 2–4 products from the same group to compare them with AI.{branch?<> You're comparing <strong>{branch}</strong>, so products from other groups are locked.</>:""}{anchor?" The current product is pinned.":""} Your filters stay applied.</p>}
    {selecting&&<div className="compare-tray" role="region" aria-label="Compare selection"><div className="compare-tray-slots" aria-hidden="true">{[0,1,2,3].map(i=><span key={i} className={i<selected.length?"is-filled":""}>{i<selected.length?"✓":"+"}</span>)}</div><p aria-live="polite"><strong>{selected.length} of 4 selected</strong>{branch?<span>Group: {branch}</span>:null}</p><button type="button" className="compare-tray-clear" onClick={()=>choose(anchor?[anchor.product_id]:[])}>Clear</button><button type="button" className="compare-tray-go" disabled={selected.length<2||selected.length>4} onClick={()=>open("compare")}><span aria-hidden="true">✦</span> Compare with AI</button></div>}
    {children?.({selecting,selected,toggle,disabled})}
    {anchor&&selecting&&<fieldset className="detail-compare-options"><legend>Add 1–3 products in {anchor.branch}</legend>{catalog.filter(p=>p.product_id!==anchor.product_id).map(p=><label key={p.product_id}><input type="checkbox" checked={selected.includes(p.product_id)} disabled={disabled(p)} onChange={()=>toggle(p)}/>{p.name} · {p.branch}</label>)}</fieldset>}
    <dialog ref={dialog} aria-label="AI Copilot" className="copilot-dialog" onCancel={()=>{setOpened(false);abort.current?.abort();setBusy(false);}} onClose={()=>setOpened(false)}>
      <header className="copilot-head"><span className="copilot-spark" aria-hidden="true">✦</span><div><h2>Dony AI Copilot</h2><p>{mode==="compare"?`Compare · ${branch??"—"} · ${selected.length} products`:"Advisory · no products selected"}</p></div><button type="button" className="copilot-close" aria-label="Close" onClick={()=>{setOpened(false);abort.current?.abort();setBusy(false);}}>×</button></header>
      <div className="copilot-body">
        {mode==="compare"?<><p className="copilot-scope">Comparison scope: <strong>{branch??"—"}</strong> · only same-group products can be added</p><ul className="copilot-chips">{selected.map(id=>catalog.find(p=>p.product_id===id)?.name??id).map(n=><li key={n}>{n}</li>)}</ul>{!answer&&!busy&&<button type="button" className="copilot-primary" disabled={busy} onClick={()=>void send()}>Generate comparison</button>}</>
        :<div className="copilot-bubble is-ai">Ask me to suggest a garment for a role, season or budget, or how to print your logo. I only answer from Dony's catalog data.</div>}
        {asked&&<div className="copilot-bubble is-user">{asked}</div>}
        {error&&<p role="alert" className="catalog-message">{error}</p>}{busy&&<p role="status" className="copilot-typing">AI Copilot is preparing a grounded answer…</p>}
        {answer&&mode==="compare"&&<div className="copilot-table" role="region" aria-label="Product comparison facts" tabIndex={0}><table><thead><tr><th/>{answer.products.map(p=><th key={p.product_id} scope="col"><a href={`/products/${p.product_id}`}>{p.facts.name}</a><small>v{p.product_version}</small></th>)}</tr></thead><tbody>
          <tr className="copilot-group"><th colSpan={answer.products.length+1}>Price / piece by order quantity</th></tr>
          <tr><th scope="row">Quantity tiers</th>{answer.products.map(p=><td key={p.product_id}>{p.facts.tiers.map(t=><p key={t.from}>{t.from}–{t.to??"∞"} pcs: <b>{t.unit_price_vnd.toLocaleString("vi-VN")} ₫</b></p>)}</td>)}</tr>
          <tr className="copilot-group"><th colSpan={answer.products.length+1}>Fabric · material profile</th></tr>
          <tr><th scope="row">Materials</th>{answer.products.map(p=><td key={p.product_id}>{p.facts.materials.map(m=><div key={m.label}><strong>{m.label}</strong><p>+{m.surcharge_vnd.toLocaleString("vi-VN")} ₫ / garment</p>{m.profile?<dl>{Object.entries(m.profile).filter(([k])=>!["material_label"].includes(k)).map(([k,v])=><div key={k}><dt>{k.replaceAll("_json","").replaceAll("_"," ")}</dt><dd>{Array.isArray(v)?v.join(" · "):v===null?"Chưa đủ dữ liệu":String(v)}</dd></div>)}</dl>:<p>Chưa đủ dữ liệu, Dony sẽ liên hệ trực tiếp.</p>}</div>)}</td>)}</tr>
          <tr className="copilot-group"><th colSpan={answer.products.length+1}>Print &amp; production</th></tr>
          <tr><th scope="row">Print options</th>{answer.products.map(p=><td key={p.product_id}>{p.facts.print_methods.map((m,i)=><p key={i}>{m.option} · +{m.surcharge_vnd.toLocaleString("vi-VN")} ₫ / garment{m.method?` · ${m.method.notes??""}`:""}</p>)}</td>)}</tr>
          <tr><th scope="row">MOQ / per-order ceiling</th>{answer.products.map(p=><td key={p.product_id}>{p.facts.min_order_quantity} / {p.facts.max_units_per_order}</td>)}</tr>
        </tbody></table></div>}
        {answer&&<div className={mode==="compare"?"copilot-verdict":"copilot-bubble is-ai"}>{mode==="compare"&&<p className="copilot-verdict-title">✦ AI verdict</p>}<p className="copilot-answer" aria-live="polite">{answer.answer}</p>
          {answer.candidate_product_ids.length>0&&<ul className="copilot-candidates">{answer.candidate_product_ids.map(id=><li key={id}><a href={`/products/${id}`}>{answer.products.find(p=>p.product_id===id)?.facts.name??"View product"}</a></li>)}</ul>}
          <p className="copilot-grounding">Catalogue information; quantity tiers use the total garment quantity. Colours share the same price table. This is not a confirmed quote or delivery promise.</p></div>}
      </div>
      <footer className="copilot-foot">{member?<form onSubmit={e=>{e.preventDefault();void send(true);}}>{mode==="advisory"&&<label className="copilot-limit">Maximum candidates<select value={limit} onChange={e=>setLimit(Number(e.target.value))}>{[4,5,6,7,8].map(n=><option key={n}>{n}</option>)}</select></label>}<div className="copilot-input"><input ref={firstQuestion} aria-label={mode==="compare"?"Follow-up question":"Describe what you need"} placeholder={mode==="compare"?"Ask a follow-up about these products…":"Ask about fabric, fit or printing…"} value={question} maxLength={1000} required onChange={e=>setQuestion(e.target.value)}/><button disabled={busy||!question.trim()} type="submit" aria-label="Send question">➤</button></div><p>Only the latest five exchanges are retained for this signed-in session, for up to 30 minutes.</p></form>
        :<div className="copilot-guest"><p><strong>Sign in to ask follow-up questions.</strong> Guests can read comparisons.</p><a href={`/login?return_to=${encodeURIComponent(returnTo)}`}>Sign in to ask questions</a></div>}</footer>
    </dialog></>;
}
