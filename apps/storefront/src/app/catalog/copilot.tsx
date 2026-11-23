"use client";
import {useEffect,useRef,useState} from "react";
import type {ReactNode} from "react";
import {displayName,styleName} from "../../lib/catalog-styles";
import {printMethodLabel} from "../../../../../packages/domain/catalog/print-rules";
type Candidate={product_id:string;name:string;branch:string;sku?:string;image_id?:string|null;catalog_image_url?:string};
type Profile=Record<string,unknown>|null;
type Fact={product_id:string;product_version:number;branch:string;facts:{name:string;sku?:string;min_order_quantity:number;max_units_per_order:number;tiers:{from:number;to:number|null;unit_price_vnd:number}[];materials:{label:string;surcharge_vnd:number;profile:Profile}[];print_methods:{option:string;surcharge_vnd:number;method:Record<string,unknown>|null}[];industries?:string[]}};
type Intent={industries:string[];criteria:string[];season:"hot"|"cold"|null;searched?:number;matched?:number};
type Answer={answer:string;candidate_product_ids:string[];products:Fact[];intent?:Intent};
const shown=(name:string)=>displayName(styleName(name));
const money=(n:number)=>`${n.toLocaleString("vi-VN")} ₫`;
// MFG-04 5.6.3: scores 1–5 per fabric criterion, shown as dots (S14-03).
const criteria:[string,string][]=[["breathability","Breathability / sweat"],["wash_durability","Machine-wash durability"],["wrinkle_resistance","Wrinkle resistance"],["abrasion_resistance","Abrasion resistance"],["stretch","Stretch"],["shape_retention","Shape retention"]];
const criterionLabel:Record<string,string>=Object.fromEntries(criteria);
const score=(p:Profile,key:string)=>typeof p?.[`score_${key}`]==="number"?Number(p[`score_${key}`]):null;
const Dots=({n}:{n:number})=><span className="copilot-dots" aria-label={`${n} of 5`}>{[1,2,3,4,5].map(i=><i key={i} className={i<=n?"is-on":""}/>)} <b>{n}/5</b></span>;
const fromPrice=(f:Fact["facts"])=>f.tiers.length?Math.min(...f.tiers.map(t=>t.unit_price_vnd))+(f.materials.length?Math.min(...f.materials.map(m=>m.surcharge_vnd)):0):null;
const followUps=["Which one is better for heavy sweat?","Which survives daily machine washing?","Best print for a 6-colour logo?"];

export function Copilot({products,anchor,launcher=false,children}:{products:Candidate[];anchor?:Candidate;launcher?:boolean;children?:(state:{selecting:boolean;selected:string[];toggle:(p:Candidate)=>void;disabled:(p:Candidate)=>boolean;reason:(p:Candidate)=>string})=>ReactNode}) {
  const [selecting,setSelecting]=useState(false),[selected,setSelected]=useState<string[]>(anchor?[anchor.product_id]:[]),[catalog,setCatalog]=useState<Candidate[]>(products),[mode,setMode]=useState<"compare"|"advisory">("compare"),[question,setQuestion]=useState(""),[answer,setAnswer]=useState<Answer>(),[error,setError]=useState(""),[busy,setBusy]=useState(false),[member,setMember]=useState(false),[name,setName]=useState(""),[opened,setOpened]=useState(false),[asked,setAsked]=useState(""),[wide,setWide]=useState(false),[past,setPast]=useState<{question:string;answer:string}[]>([]),[contextId,setContextId]=useState<string>();
  const limit=4;
  const dialog=useRef<HTMLDialogElement>(null),abort=useRef<AbortController|null>(null);
  const [returnTo,setReturnTo]=useState("/catalog");
  useEffect(()=>{setCatalog(c=>[...new Map([...c,...products].map(p=>[p.product_id,p])).values()]);},[products]);
  useEffect(()=>{
    const c=new AbortController();fetch("/api/auth/session",{signal:c.signal,cache:"no-store"}).then(async r=>{setMember(r.ok);if(r.ok){const b=await r.json();setName(String(b.full_name??"").trim().split(/\s+/).pop()??"");}}).catch(()=>setMember(false));
    setReturnTo(window.location.pathname+window.location.search+window.location.hash);
    const hash=new URLSearchParams(window.location.hash.slice(1)),ids=hash.get("compare")?.split(",").filter(x=>/^[a-f0-9-]{36}$/i.test(x))??[];
    if(ids.length&&ids.length<=4&&(!anchor||ids.includes(anchor.product_id))){setSelected(ids);setSelecting(true);}
    if(hash.get("advisory")==="1"){setMode("advisory");setOpened(true);}
    if(anchor||ids.length)fetch("/api/catalog?page_size=100",{signal:c.signal,cache:"no-store"}).then(async r=>{if(!r.ok)throw new Error("Candidates unavailable.");return r.json();}).then(b=>setCatalog(b.products)).catch(()=>{});
    return()=>{c.abort();abort.current?.abort();};
  },[anchor?.product_id]);
  useEffect(()=>{if(opened&&!dialog.current?.open)dialog.current?.showModal();if(!opened&&dialog.current?.open)dialog.current?.close();},[opened]);
  const group=catalog.find(p=>p.product_id===selected[0])?.branch??anchor?.branch;
  const disabled=(p:Candidate)=>p.product_id===anchor?.product_id||(!selected.includes(p.product_id)&&((!!group&&p.branch!==group)||selected.length>=4));
  const reason=(p:Candidate)=>!!group&&p.branch!==group?`Only compare within: ${group}`:selected.length>=4&&!selected.includes(p.product_id)?"Up to 4 products":"";
  function choose(ids:string[]){setSelected(ids);setAnswer(undefined);abort.current?.abort();setBusy(false);const url=new URL(window.location.href);url.hash=ids.length?new URLSearchParams({compare:ids.join(",")}).toString():"";window.history.replaceState(null,"",url);setReturnTo(url.pathname+url.search+url.hash);}
  const toggle=(p:Candidate)=>{if(disabled(p))return;choose(selected.includes(p.product_id)?selected.filter(id=>id!==p.product_id):[...selected,p.product_id]);};
  async function send(followup=false,text=question){
    if(busy)return;abort.current?.abort();const c=new AbortController();abort.current=c;setBusy(true);setError("");setAnswer(undefined);
    const q=followup||mode==="advisory"?text:"";setAsked(q);const language=document.documentElement.lang==="vi"?"vi":"en";
    try{const r=await fetch("/api/catalog/copilot",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode,...(mode==="compare"?{product_ids:selected}:{candidate_limit:limit,...(contextId?{context_product_id:contextId}:{})}),question:q,language}),signal:c.signal});const b=await r.json();if(r.status===401)setMember(false);
      // Customers see a plain message; codes and request ids stay out of the UI.
      if(!r.ok)throw new Error(b.error?.message??"AI Copilot is unavailable right now.");setAnswer(b);if(q)setPast(h=>[...h,{question:q,answer:b.answer}].slice(-5));setAsked("");if(followup)setQuestion("");}
    catch(e){if((e as Error).name!=="AbortError")setError(e instanceof Error?e.message:"AI Copilot is unavailable right now.");}finally{if(abort.current===c)setBusy(false);}
  }
  function open(next:"compare"|"advisory"){setMode(next);setAnswer(undefined);setError("");setAsked("");setOpened(true);
    // Product pages pin their product as the advisory context; the last five exchanges for that context are restored.
    const ctx=next==="advisory"?window.location.pathname.match(/^\/products\/([0-9a-f-]{36})/i)?.[1]:undefined;setContextId(ctx);
    const expected=next==="compare"?selected:ctx?[ctx]:[];
    fetch("/api/catalog/copilot",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(h=>setPast(h&&JSON.stringify(h.selection)===JSON.stringify(expected)?h.exchanges:[])).catch(()=>setPast([]));const url=new URL(window.location.href);const h=new URLSearchParams(url.hash.slice(1));if(next==="advisory")h.set("advisory","1");else h.delete("advisory");url.hash=h.toString();window.history.replaceState(null,"",url);setReturnTo(url.pathname+url.search+url.hash);}
  const close=()=>{setOpened(false);abort.current?.abort();setBusy(false);};
  const ask=(text:string)=>{if(!member){window.location.assign(`/login?return_to=${encodeURIComponent(returnTo)}`);return;}setQuestion(text);void send(true,text);};
  // Advisory candidates: "Compare these" accepts one compare group only (MFG-04 5.6.5).
  const candidates=answer?.candidate_product_ids.map(id=>answer.products.find(p=>p.product_id===id)).filter((p):p is Fact=>!!p)??[];
  const groups=[...new Set(candidates.map(c=>c.branch))];
  const compareThese=()=>{choose(candidates.slice(0,4).map(c=>c.product_id));setSelecting(true);open("compare");};
  const best=(key:string)=>answer?Math.max(0,...answer.products.map(p=>Math.max(0,...p.facts.materials.map(m=>score(m.profile,key)??0)))):0;
  const image=(id:string)=>{const c=catalog.find(p=>p.product_id===id);return c?.catalog_image_url??(c?.image_id?`/api/catalog/images/${c.image_id}`:null);};

  if(launcher)return <><Launcher onOpen={()=>open("advisory")}/>{dialogEl()}</>;
  return <><div className="compare-toolbar"><button type="button" className={selecting?"is-active":""} onClick={()=>setSelecting(!selecting)}><span aria-hidden="true">✦</span> {selecting?"Exit compare mode":"Compare with AI"}</button></div>
    {selecting&&<p className="compare-banner" role="status"><strong>Compare mode on.</strong> Tick 2–4 products from the same group to compare them with AI.{group?<> You&apos;re comparing <strong>{group}</strong>, so products from other groups are locked.</>:""}{anchor?" The current product is pinned.":""} Your filters stay applied.</p>}
    {selecting&&<div className="compare-tray" role="region" aria-label="Compare selection"><div className="compare-tray-slots" aria-hidden="true">{[0,1,2,3].map(i=><span key={i} className={i<selected.length?"is-filled":""}>{i<selected.length?"✓":"+"}</span>)}</div><p aria-live="polite"><strong>{selected.length} of 4 selected</strong>{group?<span>Group: {group}</span>:null}</p><button type="button" className="compare-tray-clear" onClick={()=>choose(anchor?[anchor.product_id]:[])}>Clear</button><button type="button" className="compare-tray-go" disabled={selected.length<2||selected.length>4} onClick={()=>open("compare")}><span aria-hidden="true">✦</span> Compare</button></div>}
    {children?.({selecting,selected,toggle,disabled,reason})}
    {anchor&&selecting&&<fieldset className="detail-compare-options"><legend>Add 1–3 products in {anchor.branch}</legend>{catalog.filter(p=>p.product_id!==anchor.product_id).map(p=><label key={p.product_id} title={reason(p)||undefined}><input type="checkbox" checked={selected.includes(p.product_id)} disabled={disabled(p)} onChange={()=>toggle(p)}/>{shown(p.name)} · {p.branch}</label>)}</fieldset>}
    {dialogEl()}</>;
  function dialogEl(){return <dialog ref={dialog} aria-label="AI Copilot" className={`copilot-dialog${wide?" is-wide":""}`} onCancel={close} onClose={()=>setOpened(false)}>
      <header className="copilot-head"><span className="copilot-spark" aria-hidden="true">✦</span><div><h2>Dony AI Copilot</h2><p>{mode==="compare"?`Compare · ${group??"—"} · ${selected.length} products`:`Advisory${contextId?" · about this product":""}`}</p></div>
        <button type="button" className="copilot-icon" aria-pressed={wide} aria-label={wide?"Restore panel size":"Expand panel"} title={wide?"Restore":"Expand"} onClick={()=>setWide(v=>!v)}>{wide?"⤡":"⤢"}</button>
        <button type="button" className="copilot-icon" aria-label="Close" onClick={close}>×</button></header>
      <div className="copilot-body">
        {mode==="compare"?<><p className="copilot-scope">Comparison scope: <strong>{group??"—"}</strong> · only same-group products can be added</p>
          <ul className="copilot-chips">{selected.map(id=>{const p=catalog.find(x=>x.product_id===id);return <li key={id}>{shown(p?.name??"Product")}{id!==anchor?.product_id&&<button type="button" aria-label={`Remove ${shown(p?.name??"product")}`} onClick={()=>choose(selected.filter(x=>x!==id))}>×</button>}</li>;})}
            {selected.length<4&&<li className="copilot-add"><button type="button" onClick={()=>{close();setSelecting(true);}}>+ Add product ({4-selected.length} left)</button></li>}</ul>
          {!answer&&!busy&&<button type="button" className="copilot-primary" disabled={busy||selected.length<2} onClick={()=>void send()}>Generate comparison</button>}</>
        :<div className="copilot-bubble is-ai">{name?`Hi ${name}! `:"Hi! "}Ask me to suggest a garment for a role, season or budget, or how to print your logo. I only answer from Dony&apos;s catalog data.</div>}
        {past.map((x,i)=><div key={i} className="copilot-past"><div className="copilot-bubble is-user">{x.question}</div><div className="copilot-bubble is-ai">{x.answer}</div></div>)}
        {asked&&<div className="copilot-bubble is-user">{asked}</div>}
        {error&&<p role="alert" className="copilot-error">{error}</p>}{busy&&<p role="status" className="copilot-typing">AI Copilot is preparing a grounded answer…</p>}
        {answer&&mode==="compare"&&<div className="copilot-table" role="region" aria-label="Product comparison facts" tabIndex={0}><table><thead><tr><th/>{answer.products.map(p=><th key={p.product_id} scope="col"><small>{p.facts.sku}</small><a href={`/products/${p.product_id}`}>{shown(p.facts.name)}</a></th>)}</tr></thead><tbody>
          <tr className="copilot-group"><th colSpan={answer.products.length+1}>Price / piece by order quantity</th></tr>
          {(answer.products[0]?.facts.tiers??[]).map((t,i)=>{const row=answer.products.map(p=>{const tier=p.facts.tiers[i];return tier?tier.unit_price_vnd+(p.facts.materials.length?Math.min(...p.facts.materials.map(m=>m.surcharge_vnd)):0):null;});const low=Math.min(...row.filter((n):n is number=>n!==null));
            return <tr key={t.from}><th scope="row">{Math.max(t.from,answer.products[0].facts.min_order_quantity)}–{t.to??"+"} pcs</th>{row.map((n,j)=><td key={j} className={n===low&&row.length>1?"is-best":""}>{n===null?"—":money(n)}</td>)}</tr>;})}
          <tr className="copilot-group"><th colSpan={answer.products.length+1}>Fabric · material profile</th></tr>
          <tr><th scope="row">Material</th>{answer.products.map(p=><td key={p.product_id}>{p.facts.materials.map(m=><p key={m.label}>{m.label}{m.surcharge_vnd?` · +${money(m.surcharge_vnd)}`:""}</p>)}</td>)}</tr>
          {criteria.map(([key,label])=>{const top=best(key);return <tr key={key}><th scope="row">{label}</th>{answer.products.map(p=>{const scores=p.facts.materials.map(m=>({m,n:score(m.profile,key)}));const max=Math.max(0,...scores.map(s=>s.n??0));
            return <td key={p.product_id} className={max&&max===top&&answer.products.length>1?"is-best":""}>{scores.some(s=>s.n!==null)?scores.map(s=><p key={s.m.label}>{p.facts.materials.length>1&&<small>{s.m.label} </small>}{s.n!==null?<Dots n={s.n}/>:"—"}</p>):<span className="copilot-missing">No data yet</span>}</td>;})}</tr>;})}
          <tr className="copilot-group"><th colSpan={answer.products.length+1}>Print &amp; production</th></tr>
          <tr><th scope="row">Print methods</th>{answer.products.map(p=><td key={p.product_id}>{[...new Set(p.facts.print_methods.filter(o=>o.method).map(o=>printMethodLabel({code:(o.method!.code as string)??null,name:String(o.method!.name)})))].join(" · ")||"—"}</td>)}</tr>
          <tr><th scope="row">MOQ / max per order</th>{answer.products.map(p=><td key={p.product_id}>{p.facts.min_order_quantity} / {p.facts.max_units_per_order} pcs</td>)}</tr>
        </tbody></table></div>}
        {answer&&mode==="advisory"&&answer.intent&&<p className="copilot-intent"><span aria-hidden="true">⛁</span> Intent: {[answer.intent.industries.length?`industry = ${answer.intent.industries.join(", ")}`:null,answer.intent.season?`season = ${answer.intent.season}`:null,answer.intent.criteria.length?`priority = ${answer.intent.criteria.map(c=>criterionLabel[c]??c).join(", ")}`:null].filter(Boolean).join(" · ")||"general request"}. Searched {answer.intent.searched} Published products → {candidates.length} candidates{candidates.length<limit?` (only ${answer.intent.matched??candidates.length} matched your request)`:""}.</p>}
        {answer&&<div className={mode==="compare"?"copilot-verdict":"copilot-bubble is-ai"}>{mode==="compare"&&<p className="copilot-verdict-title">✦ AI verdict</p>}<p className="copilot-answer" aria-live="polite">{answer.answer}</p>
          {mode==="advisory"&&candidates.length>0&&<><ul className="copilot-cards">{candidates.map(c=>{const img=image(c.product_id),from=fromPrice(c.facts);return <li key={c.product_id}>{img?<img src={img} alt=""/>:<span className="copilot-card-empty" aria-hidden="true"/>}<div><a href={`/products/${c.product_id}`}><strong>{shown(c.facts.name)}</strong></a><small>{c.facts.materials.map(m=>m.label).join(" · ")}{answer.intent?.criteria.length?` · ${answer.intent.criteria.map(k=>{const n=Math.max(0,...c.facts.materials.map(m=>score(m.profile,k)??0));return n?`${(criterionLabel[k]??k).split(" ")[0].toLowerCase()} ${n}/5`:null;}).filter(Boolean).join(", ")}`:""}</small></div>{from!==null&&<b>from {money(from)}</b>}</li>;})}</ul>
            <div className="copilot-actions">{candidates.length>1&&groups.length===1&&<button type="button" className="copilot-primary" onClick={compareThese}>Compare these {Math.min(4,candidates.length)}</button>}<a className="copilot-secondary" href={`/products/${candidates[0].product_id}`}>View {shown(candidates[0].facts.name)}</a></div>
            {groups.length>1&&<p className="copilot-note">These suggestions span {groups.join(", ")}. Comparison works within one group at a time.</p>}</>}
          {mode==="compare"&&answer.candidate_product_ids.length>0&&<ul className="copilot-candidates">{answer.candidate_product_ids.map(id=><li key={id}><a href={`/products/${id}`}>{shown(answer.products.find(p=>p.product_id===id)?.facts.name??"View product")}</a></li>)}</ul>}
          <p className="copilot-grounding">Grounded in Product · MaterialProfile · PrintMethod · Published products only. Reference prices, not a confirmed quote or delivery promise.</p></div>}
        {answer&&mode==="compare"&&<div className="copilot-followups"><p>Ask a follow-up</p>{followUps.map(f=><button type="button" key={f} onClick={()=>ask(f)}>{f}</button>)}</div>}
      </div>
      <footer className="copilot-foot">{member?<form onSubmit={e=>{e.preventDefault();void send(true);}}><div className="copilot-input"><input aria-label={mode==="compare"?"Follow-up question":"Describe what you need"} placeholder={mode==="compare"?"Ask a follow-up about these products…":"Ask about fabric, fit or printing…"} value={question} maxLength={1000} required onChange={e=>setQuestion(e.target.value)}/><button disabled={busy||!question.trim()} type="submit" aria-label="Send question">➤</button></div><p>Answers use Dony&apos;s Published catalog data only · keeps your last 5 questions as context for 30 minutes.</p></form>
        :<div className="copilot-guest"><p><strong>Sign in to ask follow-up questions.</strong> You can view this comparison without an account.</p><a href={`/login?return_to=${encodeURIComponent(returnTo)}`}>Sign in</a></div>}</footer>
    </dialog>;}
}

// Floating launcher (S14-04): Copilot, hotline and Zalo; drag to move, position kept for this browser.
function Launcher({onOpen}:{onOpen:()=>void}){
  const [pos,setPos]=useState<{right:number;bottom:number}>({right:20,bottom:24});const drag=useRef<{x:number;y:number;r:number;b:number;moved:boolean}|null>(null);
  useEffect(()=>{try{const v=JSON.parse(localStorage.getItem("copilot-launcher")??"null");if(v&&typeof v.right==="number")setPos(v);}catch{}},[]);
  const down=(e:React.PointerEvent)=>{drag.current={x:e.clientX,y:e.clientY,r:pos.right,b:pos.bottom,moved:false};(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);};
  const move=(e:React.PointerEvent)=>{const d=drag.current;if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.abs(dx)+Math.abs(dy)>4)d.moved=true;
    setPos({right:Math.min(window.innerWidth-70,Math.max(8,d.r-dx)),bottom:Math.min(window.innerHeight-200,Math.max(8,d.b-dy))});};
  const up=()=>{const d=drag.current;drag.current=null;if(d?.moved){try{localStorage.setItem("copilot-launcher",JSON.stringify(pos));}catch{}}return d?.moved;};
  return <div className="copilot-launcher" style={{right:pos.right,bottom:pos.bottom}}>
    <button type="button" className="copilot-launcher-ai" aria-label="Open AI Copilot" title="Open AI Copilot · Drag to move" onPointerDown={down} onPointerMove={move} onPointerUp={e=>{if(!up())onOpen();e.preventDefault();}}><span aria-hidden="true">✦</span></button>
    <a className="copilot-launcher-call" href="tel:0901893234" aria-label="Hotline 090 189 3234" title="Hotline 090 189 3234"><span aria-hidden="true">✆</span></a>
    <a className="copilot-launcher-zalo" href="https://zalo.me/0901893234" target="_blank" rel="noopener noreferrer" aria-label="Chat on Zalo" title="Chat on Zalo">Zalo</a>
  </div>;
}
