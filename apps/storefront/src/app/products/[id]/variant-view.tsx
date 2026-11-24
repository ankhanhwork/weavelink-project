"use client";
import {useEffect,useState} from "react";

// S15 owner decision 2026-11-23: the gallery and the sticky summary follow the material/colour picked in MaterialPricing.
export type Variant={material:string;color:string;hex?:string};
export const VARIANT_EVENT="weavelink-variant";
export function announceVariant(v:Variant){window.dispatchEvent(new CustomEvent<Variant>(VARIANT_EVENT,{detail:v}));}
function useVariant(){const [v,setV]=useState<Variant>();useEffect(()=>{const on=(e:Event)=>setV((e as CustomEvent<Variant>).detail);window.addEventListener(VARIANT_EVENT,on);return()=>window.removeEventListener(VARIANT_EVENT,on);},[]);return v;}

export function VariantGallery({base,alt,images}:{base:string|null;alt:string;images:{material:string;color:string;asset_id:string;side?:string}[]}){
  const v=useVariant(),[side,setSide]=useState("Front");
  const match=v?images.filter(i=>i.material===v.material&&i.color===v.color):[];
  const pick=match.length?match:v?images.filter(i=>i.color===v.color):[];
  const exact=pick.find(i=>(i.side??"Front")===side)??pick[0];
  const src=exact?`/api/catalog/images/${exact.asset_id}`:base;
  if(!src)return <div className="detail-image detail-image-empty">Image unavailable</div>;
  // Until a photo of this colour exists the base photo stays, labelled so the colour is not misread.
  const other=!exact&&!!v&&images.length>=0;
  return <div className="detail-gallery">
    <img className="detail-image" src={src} alt={v?`${alt} · ${v.color} · ${v.material}`:alt}/>
    {other&&<span className="detail-tint-note">Photo shows another colour</span>}
    {pick.length>1&&<div className="detail-sides" role="group" aria-label="Photo side">{["Front","Back"].filter(s=>pick.some(i=>(i.side??"Front")===s)).map(s=><button key={s} type="button" aria-pressed={side===s} onClick={()=>setSide(s)}><img src={`/api/catalog/images/${pick.find(i=>(i.side??"Front")===s)!.asset_id}`} alt=""/>{s}</button>)}</div>}
  </div>;
}

export function StickySummary({name,thumb,price,sizes,customizeHref}:{name:string;thumb:string|null;price:string|null;sizes:string[];customizeHref:string}){
  const v=useVariant(),[show,setShow]=useState(false);
  useEffect(()=>{const target=document.getElementById("product-name");if(!target)return;const o=new IntersectionObserver(([e])=>setShow(!e.isIntersecting&&e.boundingClientRect.top<0));o.observe(target);return()=>o.disconnect();},[]);
  return <div className={`detail-sticky${show?" is-shown":""}`} aria-hidden={!show}>
    <div className="detail-sticky-product">{thumb&&<img src={thumb} alt=""/>}<div><strong>{name}</strong>{price&&<span>From {price}</span>}</div></div>
    {v&&<div className="detail-sticky-group"><small>Colour</small><span className="detail-sticky-colour"><i style={{background:v.hex??"#ddd"}}/>{v.color}</span><small>{v.material}</small></div>}
    <div className="detail-sticky-group"><small>Sizes</small><span>{sizes.join(" · ")}</span><a href="#size-guide">Size guide</a></div>
    <a className="detail-sticky-cta" href={customizeHref} tabIndex={show?0:-1}>Customize &amp; get a quote</a>
  </div>;
}
