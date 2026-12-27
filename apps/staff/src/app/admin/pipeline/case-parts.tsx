import {Icon} from "@weavelink/auth/icon";
import {useEffect,useRef,useState,type ReactNode} from "react";
import {useGlidingInk} from "../../ink-tabs";
import {BOARD} from "../../../lib/pipeline-card";

// Pieces of the case page: stage bar, "what to do now" and the property grid (layout after the MyFiin opportunity page).
const HINTS:Record<string,string>={
  "Not contacted":"Call or message the customer, then log the interaction.",
  "Contacted":"Complete the need, quantity and wanted date, then choose the design route.",
  "To assess":"Assess the design request and propose the fee.",
  "Designing":"Deliver the design by the committed date.",
  "Waiting for the customer":"Follow up: the customer has to answer before design work goes on.",
  "No price requested yet":"The design is ready. Help the customer get the price and place the order.",
  "Waiting for Dony to quote":"The Sales Admin sends the price.",
  "Quoted":"Remind the customer to order before the price expires.",
  "Quote expired":"Ask whether the customer still needs it; they can request a new price.",
  "Sample":"Make the sample and get the customer's approval.",
  "Contract and deposit":"Follow up on the contract and the deposit.",
  "Production":"Keep the customer informed while Dony produces.",
  "Delivering":"Confirm the delivery with the customer.",
  "Awaiting payment":"Follow up on the remaining payment.",
};

export function StageBar({col,sub,next}:{col:string;sub:string;next:{label:string;who:"dony"|"customer"}|null}){
  const path=BOARD.filter(c=>c.key!=="lost"),at=path.findIndex(c=>c.key===col);
  return <section className="cd-stage" aria-label="Pipeline stage">
    {col==="lost"?<p className="cd-lost">Lost</p>
      :<ol className="cd-bar">{path.map((c,i)=><li key={c.key} data-state={i<at?"done":i===at?"now":"todo"} aria-current={i===at?"step":undefined}><i/><span>{c.label}</span></li>)}</ol>}
    {(sub||next)&&<p className="cd-now">{sub&&<b>{sub}</b>}{next&&<span className={`cd-who is-${next.who}`}>{next.who==="dony"?"Dony's turn":"Customer's turn"}: <em>{next.label}</em></span>}{HINTS[sub]&&<small>{HINTS[sub]}</small>}</p>}
  </section>;
}

export function Properties({rows}:{rows:[string,ReactNode,boolean?][]}){
  return <dl className="cd-props">{rows.map(([label,value,wide])=><div key={label} className={wide?"is-wide":undefined}><dt>{label}</dt><dd>{value===null||value===undefined||value===""?"—":value}</dd></div>)}</dl>;
}

/** A value edited where it is shown: click, type, then Enter or click away to save; Escape cancels. */
export function EditText({value,display,type="text",label,disabled,multiline,onSave}:{value:string;display?:ReactNode;type?:"text"|"number"|"date";label:string;disabled?:boolean;multiline?:boolean;onSave:(v:string)=>Promise<boolean>}){
  const [draft,setDraft]=useState<string|null>(null);
  if(disabled)return <>{display??(value||"—")}</>;
  if(draft===null)return <button type="button" className="cd-value" title={`Edit ${label}`} onClick={()=>setDraft(value)}>{display??(value||<span className="cd-empty">Add</span>)}</button>;
  const changed=draft.trim()!==value;
  const done=async()=>{if(!changed){setDraft(null);return;}if(await onSave(draft.trim()))setDraft(null);};
  const keys=(e:{key:string;preventDefault:()=>void})=>{if(e.key==="Escape")setDraft(null);else if(e.key==="Enter"&&!multiline){e.preventDefault();void done();}};
  return multiline
    ?<textarea className="cd-input" data-unsaved-lead-edit={changed} aria-label={label} autoFocus rows={3} maxLength={200} value={draft} onChange={e=>setDraft(e.target.value)} onBlur={()=>void done()} onKeyDown={keys}/>
    :<input className="cd-input" data-unsaved-lead-edit={changed} aria-label={label} autoFocus type={type} min={type==="number"?1:undefined} value={draft} onChange={e=>setDraft(e.target.value)} onBlur={()=>void done()} onKeyDown={keys}/>;
}

export type Step={label:string;state:"done"|"now"|"todo";run?:()=>void;why?:string};
/** Clicking a step on the stage bar opens what can be done next. */
export function StageTrack({steps,end,note,onPick}:{steps:Step[];end?:ReactNode;note?:ReactNode;onPick:(s:Step)=>void}){
  return <section className="cd-track" aria-label="Pipeline stage">
    <div className="cd-track-row">
      <ol className="cd-bar" style={{gridTemplateColumns:`repeat(${steps.length},minmax(0,1fr))`}}>{steps.map(s=><li key={s.label} data-state={s.state}>
        <button type="button" aria-current={s.state==="now"?"step":undefined} title="See the next step" onClick={()=>onPick(s)}><i/><span>{s.label}</span></button></li>)}</ol>
      {end}
    </div>
    {note&&<p className="cd-note">{note}</p>}
  </section>;
}

export function CaseDialog({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{ref.current?.showModal();},[]);
  return <dialog ref={ref} className="cd-dialog" aria-label={title} onClose={onClose} onClick={e=>{if(e.target===ref.current)ref.current?.close();}}>
    <header><h3>{title}</h3><button type="button" aria-label="Close" onClick={()=>ref.current?.close()}><Icon name="close" /></button></header>
    <div className="cd-dialog-body">{children}</div>
  </dialog>;
}

export type TabKey="order"|"design"|"quote"|"payment"|"production";
const TAB_LABEL:Record<TabKey,string>={design:"Design service",quote:"Quotation",order:"Order",payment:"Contract and payment",production:"Production and delivery"};
/** Every case has the same five tabs; a tab the case has not reached yet says so. */
export function CaseTabs({content,initial,counts={}}:{content:Partial<Record<TabKey,ReactNode>>;initial:TabKey;counts?:Partial<Record<TabKey,number>>}){
  const [tab,setTab]=useState<TabKey>(initial),ref=useRef<HTMLDivElement>(null);useGlidingInk(ref,[tab]);
  useEffect(()=>{const go=(e:Event)=>setTab((e as CustomEvent<TabKey>).detail);window.addEventListener("case:tab",go);return()=>window.removeEventListener("case:tab",go);},[]);
  return <>
    <div ref={ref} className="pipeline-tabs" role="tablist" aria-label="Case details">{(Object.keys(TAB_LABEL) as TabKey[]).map(k=><button key={k} type="button" role="tab" aria-selected={tab===k} onClick={()=>setTab(k)}>{TAB_LABEL[k]}{counts[k]?<small className="cd-count">{counts[k]}</small>:null}</button>)}</div>
    <div className="cd-panel" role="tabpanel">{content[tab]||<p className="cd-block cd-empty">Nothing here yet. This fills in as the case moves forward.</p>}</div>
  </>;
}
export const goTab=(tab:TabKey)=>window.dispatchEvent(new CustomEvent("case:tab",{detail:tab}));
export const initialTab=(column:string):TabKey=>column==="design"?"design":column==="quote"?"quote":column==="closing"?"payment":column==="production"||column==="completed"?"production":"design";

/** What an order gives the case page. */
export type OrderSlots={status:string;product?:string;quantity?:number;number?:string;total?:string;deposit?:ReactNode;balance?:string;delivery?:string|null;buyer?:string;buyerName?:string;phone?:string;actionable?:boolean;taxId?:string|null;address?:string;plan?:string;
  order?:ReactNode;action?:ReactNode;alert?:ReactNode;urgent?:string;designVersion?:string|null;end?:ReactNode;design?:ReactNode;quote?:ReactNode;payment?:ReactNode;production?:ReactNode;history?:{at:string;actor:string;text:string}[]};

export function CopyLink(){
  const [done,setDone]=useState(false);
  return <button type="button" className="cd-copy" onClick={()=>void navigator.clipboard.writeText(location.href).then(()=>{setDone(true);setTimeout(()=>setDone(false),1500);})}>{done?"Copied":"Copy link"}</button>;
}
