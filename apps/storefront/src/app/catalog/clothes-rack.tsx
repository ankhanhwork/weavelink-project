"use client";

import {useEffect,useRef,useState} from "react";
import type {CSSProperties,MouseEvent} from "react";
import {rackFit} from "../../lib/showroom";

export type RackItem={id:string;name:string;group?:string|null;style?:string|null;colour:string;front:string;side:string;href:string;price:string;minimum:number};

// Garments wait edge-on, as on a shop rail, and turn to face the visitor when pointed at (or tapped); the mascot talks about that garment.
export function ClothesRack({items,category,scene,onOpen}:{items:RackItem[];category:string;scene:string;onOpen:(e:MouseEvent<HTMLElement>)=>void}){
  const [on,setOn]=useState(""),[fetching,setFetching]=useState(false);
  const rack=useRef<HTMLDivElement>(null),shown=useRef(category);
  const item=items.find(i=>i.id===on),pose=fetching?"run":item?"show":"hello";
  useEffect(()=>{
    if(shown.current===category)return;
    shown.current=category;setOn("");setFetching(true);const t=setTimeout(()=>setFetching(false),1300);return ()=>clearTimeout(t);
  },[category]);
  // On a phone the rail scrolls sideways: bring the turned garment to the middle once its neighbours have moved over.
  useEffect(()=>{
    if(!on)return;
    const t=setTimeout(()=>{const r=rack.current,a=r?.querySelector<HTMLElement>("[data-on]");if(r&&a&&r.scrollWidth>r.clientWidth)r.scrollTo({left:a.offsetLeft+a.offsetWidth/2-r.clientWidth/2,behavior:"smooth"});},420);
    return ()=>clearTimeout(t);
  },[on]);
  const pickForMe=()=>{const others=items.filter(i=>i.id!==on);if(others.length)setOn(others[Math.floor(Math.random()*others.length)].id);};
  return <div className="sr-stage" onPointerLeave={e=>{if(e.pointerType==="mouse")setOn("");}}>
    {/* Decorative: the same products, with full details, are listed in the grid below. */}
    <div className="sr-rack" ref={rack} aria-hidden="true" data-few={items.length<5||undefined}><div className="sr-rail" key={`${category}|${scene}`}>{items.map((p,i)=>{const {hang,wide,shift}=rackFit(p.style,p.colour);return <a key={p.id} href={p.href} tabIndex={-1} data-on={p.id===on||undefined} data-small={wide>.6||undefined} className={i>0&&items[i-1].group!==p.group?"is-next":undefined}
      onPointerEnter={e=>{if(e.pointerType==="mouse")setOn(p.id);}} onClick={e=>{if(p.id!==on&&!e.ctrlKey&&!e.metaKey){e.preventDefault();setOn(p.id);}else onOpen(e);}} style={{"--i":i,"--hang":hang,"--wide":wide,"--shift":shift} as CSSProperties}>
      <span className="sr-hanging"><svg viewBox="0 0 30 60"><path d="M15 60V34c0-5 11-7 11-18A11 11 0 0 0 4 16"/></svg><span className="sr-views"><img className="sr-side" src={p.side} alt="" width="560" height="560"/><img className="sr-front" data-garment src={p.front} alt="" width="560" height="560"/></span></span></a>;})}</div></div>
    <div className="sr-guide" data-pose={pose}>
      <div className="sr-bubble" key={fetching?"run":on} role="status">
        {fetching?<p>Coming right up!</p>:item?<><b>{item.name}</b><p><span>From</span> <strong>{item.price}</strong></p><p><span>Minimum order</span> <strong>{item.minimum}</strong></p><a href={item.href}>View details</a></>:<p>Point at a garment and I will take it out for you!</p>}
      </div>
      <button type="button" className="sr-mascot" onClick={pickForMe}>
        {["hello","show","run"].map(p=><img key={p} data-pose={p} src={`/images/showroom/mascot-${p}.webp`} alt=""/>)}
        <span>Pick one for me</span>
      </button>
    </div>
  </div>;
}
