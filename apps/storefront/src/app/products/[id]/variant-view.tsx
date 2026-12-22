"use client";
import {useEffect,useRef,useState} from "react";
import {cutout} from "../../../lib/showroom";
import {colourLabel,sideLabel} from "./detail-labels";
import {Turntable} from "./turntable";

// S15 owner decision 2026-11-23: the gallery and the sticky summary follow the material/colour picked in MaterialPricing.
export type Variant={material:string;color:string;hex?:string};
export const VARIANT_EVENT="weavelink-variant";
export function announceVariant(v:Variant){window.dispatchEvent(new CustomEvent<Variant>(VARIANT_EVENT,{detail:v}));}
export function useVariant(){const [v,setV]=useState<Variant>();useEffect(()=>{const on=(e:Event)=>setV((e as CustomEvent<Variant>).detail);window.addEventListener(VARIANT_EVENT,on);return()=>window.removeEventListener(VARIANT_EVENT,on);},[]);return v;}

// Owner request 2026-11-24: every material × colour photo is listed; clicking one selects that material and colour, and picking a material/colour highlights its photo.
export const SELECT_EVENT="weavelink-variant-select";
export function selectVariant(v:Variant){window.dispatchEvent(new CustomEvent<Variant>(SELECT_EVENT,{detail:v}));}
type Img={material:string;color:string;asset_id:string;side?:string};
const url=(i:Img)=>`/api/catalog/images/${i.asset_id}`;
export function VariantGallery({base,alt,images,materials,materialNames,style,initialColour,lang}:{lang:"en"|"vi";base:string|null;alt:string;images:Img[];materials:string[];materialNames:Record<string,string>;style:string|null;initialColour:string}){
  const v=useVariant(),[side,setSide]=useState("Front"),[photo,setPhoto]=useState(false),strip=useRef<HTMLDivElement>(null);
  const rank=(i:Img)=>[materials.indexOf(i.material),["White","Black","Navy"].indexOf(i.color),i.side==="Back"?1:0];
  const all=[...images].sort((a,b)=>{const x=rank(a),y=rank(b);return x[0]-y[0]||x[1]-y[1]||a.color.localeCompare(b.color)||x[2]-y[2];});
  const match=v?all.filter(i=>i.material===v.material&&i.color===v.color):[];
  const pick=match.length?match:v?all.filter(i=>i.color===v.color):[];
  const exact=pick.find(i=>(i.side??"Front")===side)??pick[0];
  // Scrolls the strip only: scrollIntoView also moved the whole page on load.
  useEffect(()=>{const box=strip.current,on=box?.querySelector<HTMLElement>("[aria-current=true]");if(box&&on)box.scrollLeft+=on.getBoundingClientRect().left-box.getBoundingClientRect().left-box.clientWidth/2+on.clientWidth/2;},[exact,photo]);
  const src=exact?url(exact):base,colour=v?.color??initialColour,spins=!!cutout(style,colour),turning=spins&&!photo;
  if(!src&&!turning)return <div className="detail-image detail-image-empty">{lang==="vi"?'Không có ảnh':'Image unavailable'}</div>;
  // Until a photo of this colour exists the base photo stays, labelled so the colour is not misread.
  return <div className="detail-gallery">
    <div className="pd-stage" data-scene={["navy","black"].find(c=>c===colour.toLowerCase())??"white"}>
      {turning?<><p className="pd-word" aria-hidden="true">{alt}</p><Turntable style={style!} colour={colour} lang={lang} alt={v?`${alt} · ${colourLabel(v.color,lang)}`:alt}/></>
        :<><img className="pd-photo" src={src!} alt={v?`${alt} · ${colourLabel(v.color,lang)} · ${materialNames[v.material]??v.material}`:alt}/>{!exact&&!!v&&<span className="detail-tint-note">{lang==="vi"?'Ảnh minh họa màu khác':'Photo shows another colour'}</span>}</>}
    </div>
    {(all.length>1||spins&&all.length>0)&&<div className="detail-thumbs" ref={strip} role="group" aria-label={lang==="vi"?"Tất cả ảnh theo chất liệu và màu sắc":"All photos by material and colour"}>
      {spins&&<button type="button" aria-current={turning} onClick={()=>setPhoto(false)}><img src={cutout(style,colour)!} alt=""/><small>360°</small></button>}
      {all.map(i=><button key={i.asset_id+i.material+i.color+(i.side??"")} type="button" aria-current={!turning&&i===exact} title={`${materialNames[i.material]??i.material} · ${colourLabel(i.color,lang)} · ${sideLabel(i.side??"Front",lang)}`}
      onClick={()=>{setPhoto(true);setSide(i.side??"Front");selectVariant({material:i.material,color:i.color});}}><img src={url(i)} alt="" loading="lazy"/><small>{colourLabel(i.color,lang)} · {sideLabel(i.side??"Front",lang)}<br/>{materialNames[i.material]??i.material}</small></button>)}</div>}
  </div>;
}

export function ModelPhotos({name,images,lang}:{lang:"vi"|"en";name:string;images:{asset_id:string;label:string}[]}){
  if(!images.length)return null;
  return <section className="detail-models" aria-labelledby="models-title"><h2 id="models-title">{lang==="vi"?'Ảnh người mẫu':'Worn by models'}</h2>
    <p className="detail-hint">{lang==="vi"?"Ảnh minh họa kiểu dáng. Màu sắc, logo và độ vừa vặn theo lựa chọn của bạn.":"Illustrative photos of this garment style; colour, logo and fit of your order follow your own options."}</p>
    <div>{images.map(i=><figure key={i.asset_id}><img src={`/api/catalog/images/${i.asset_id}`} alt={lang==="vi"?`Người mẫu ${i.label==="male"?"nam":"nữ"} mặc ${name}`:`${name} worn by a ${i.label} model`} loading="lazy"/><figcaption>{i.label==="male"?(lang==="vi"?"Người mẫu nam":"Male model"):(lang==="vi"?"Người mẫu nữ":"Female model")}</figcaption></figure>)}</div>
  </section>;
}

export function StickySummary({materialNames,name,thumb,price,sizes,customizeHref,lang}:{lang:"vi"|"en";materialNames:Record<string,string>;name:string;thumb:string|null;price:string|null;sizes:string[];customizeHref:string}){
  const v=useVariant(),[show,setShow]=useState(false);
  const customize=v?`${customizeHref}&${new URLSearchParams({material:v.material,color:v.color})}`:customizeHref;
  useEffect(()=>{const target=document.getElementById("product-name");if(!target)return;const o=new IntersectionObserver(([e])=>setShow(!e.isIntersecting&&e.boundingClientRect.top<0));o.observe(target);return()=>o.disconnect();},[]);
  return <div className={`detail-sticky${show?" is-shown":""}`} aria-hidden={!show}>
    <div className="detail-sticky-product">{thumb&&<img src={thumb} alt=""/>}<div><strong>{name}</strong>{price&&<span>{lang==="vi"?"Từ":"From"} {price}</span>}</div></div>
    {v&&<div className="detail-sticky-group"><small>{lang==="vi"?"Màu sắc":"Colour"}</small><span className="detail-sticky-colour"><i style={{background:v.hex??"#ddd"}}/>{colourLabel(v.color,lang)}</span><small>{materialNames[v.material]??v.material}</small></div>}
    <div className="detail-sticky-group"><small>{lang==="vi"?'Kích cỡ':'Sizes'}</small><span>{sizes.join(" · ")}</span><a href="#size-guide">{lang==="vi"?'Bảng size':'Size guide'}</a></div>
    <a className="detail-sticky-cta" href={customize} tabIndex={show?0:-1}>{lang==="vi"?'Tùy chỉnh và nhận báo giá':'Customize & get a quote'}</a>
  </div>;
}
