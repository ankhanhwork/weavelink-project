"use client";
import {useEffect,useRef,useState} from "react";

// S15 owner decision 2026-11-23: the gallery and the sticky summary follow the material/colour picked in MaterialPricing.
export type Variant={material:string;color:string;hex?:string};
export const VARIANT_EVENT="weavelink-variant";
export function announceVariant(v:Variant){window.dispatchEvent(new CustomEvent<Variant>(VARIANT_EVENT,{detail:v}));}
function useVariant(){const [v,setV]=useState<Variant>();useEffect(()=>{const on=(e:Event)=>setV((e as CustomEvent<Variant>).detail);window.addEventListener(VARIANT_EVENT,on);return()=>window.removeEventListener(VARIANT_EVENT,on);},[]);return v;}

// Owner request 2026-11-24: every material × colour photo is listed; clicking one selects that material and colour, and picking a material/colour highlights its photo.
export const SELECT_EVENT="weavelink-variant-select";
export function selectVariant(v:Variant){window.dispatchEvent(new CustomEvent<Variant>(SELECT_EVENT,{detail:v}));}
type Img={material:string;color:string;asset_id:string;side?:string};
const url=(i:Img)=>`/api/catalog/images/${i.asset_id}`;
export function VariantGallery({base,alt,images,materials}:{base:string|null;alt:string;images:Img[];materials:string[]}){
  const v=useVariant(),[side,setSide]=useState("Front"),strip=useRef<HTMLDivElement>(null);
  const rank=(i:Img)=>[materials.indexOf(i.material),["White","Black","Navy"].indexOf(i.color),i.side==="Back"?1:0];
  const all=[...images].sort((a,b)=>{const x=rank(a),y=rank(b);return x[0]-y[0]||x[1]-y[1]||a.color.localeCompare(b.color)||x[2]-y[2];});
  const match=v?all.filter(i=>i.material===v.material&&i.color===v.color):[];
  const pick=match.length?match:v?all.filter(i=>i.color===v.color):[];
  const exact=pick.find(i=>(i.side??"Front")===side)??pick[0];
  useEffect(()=>{strip.current?.querySelector<HTMLElement>("[aria-current=true]")?.scrollIntoView({block:"nearest",inline:"nearest"});},[exact]);
  const src=exact?url(exact):base;
  if(!src)return <div className="detail-image detail-image-empty">Image unavailable</div>;
  // Until a photo of this colour exists the base photo stays, labelled so the colour is not misread.
  return <div className="detail-gallery">
    <img className="detail-image" src={src} alt={v?`${alt} · ${v.color} · ${v.material}`:alt}/>
    {!exact&&!!v&&<span className="detail-tint-note">Photo shows another colour</span>}
    {all.length>1&&<div className="detail-thumbs" ref={strip} role="group" aria-label="All photos by material and colour">{all.map(i=><button key={i.asset_id+i.material+i.color+(i.side??"")} type="button" aria-current={i===exact} title={`${i.material} · ${i.color} · ${i.side??"Front"}`}
      onClick={()=>{setSide(i.side??"Front");selectVariant({material:i.material,color:i.color});}}><img src={url(i)} alt="" loading="lazy"/><small>{i.color} · {i.side??"Front"}<br/>{i.material}</small></button>)}</div>}
  </div>;
}

export function ModelPhotos({name,images}:{name:string;images:{asset_id:string;label:string}[]}){
  if(!images.length)return null;
  return <section className="detail-models" aria-labelledby="models-title"><h2 id="models-title">Worn by models</h2>
    <p className="detail-hint">Illustrative photos of this garment style; colour, logo and fit of your order follow your own options.</p>
    <div>{images.map(i=><figure key={i.asset_id}><img src={`/api/catalog/images/${i.asset_id}`} alt={`${name} worn by a ${i.label} model`} loading="lazy"/><figcaption>{i.label==="male"?"Male model":"Female model"}</figcaption></figure>)}</div>
  </section>;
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
