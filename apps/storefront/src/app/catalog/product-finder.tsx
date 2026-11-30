"use client";
import {useEffect,useRef,useState} from "react";
import {normalize} from "../../lib/product-search";
import {synonyms} from "../../lib/search-config";
import {catalogImageSrc} from "../../lib/catalog-presentation";
type Suggestion={product_id:string;name:string;sku:string;image_id:string|null;catalog_image_url?:string;colors:string[];materials:string[];base_unit_price_vnd:number;min_order_quantity:number;match_reasons:{type:string;label:string}[]};
type Result={suggestions:Suggestion[];total:number;suggestion_total?:number;corrections:string[];popular_keywords:string[];ignored_terms?:string[]};
const swatch:Record<string,string>={White:"#fff",Navy:"#263442",Black:"#1c1c1c",Grey:"#a3a8af",Burgundy:"#7a1f2b","Royal blue":"#2453a6",Yellow:"#f2c230",Orange:"#eb6e1f",Green:"#2e8b57","Khaki grey":"#6e7378"};
// Products opened from the finder in this browser session (no server tracking, S14 recent-search rule).
type Viewed={product_id:string;name:string;img:string|null;price:number};
const VIEWED="weavelink-viewed-products";
export function ProductFinder({value,applied,onChange,onSubmit,filters}:{value:string;applied:string;onChange:(v:string)=>void;onSubmit:(v:string)=>void;filters:string}) {
  const [viewed,setViewed]=useState<Viewed[]>([]),[open,setOpen]=useState(false),[data,setData]=useState<Result>(),[error,setError]=useState(""),[loading,setLoading]=useState(false),[active,setActive]=useState(-1),[recent,setRecent]=useState<string[]>([]);
  const root=useRef<HTMLDivElement>(null),sequence=useRef(0);
  useEffect(()=>{try{const r=JSON.parse(sessionStorage.getItem("weavelink-searches")??"[]");if(Array.isArray(r))setRecent(r.filter(x=>typeof x==="string").slice(0,5));const v=JSON.parse(sessionStorage.getItem(VIEWED)??"[]");if(Array.isArray(v))setViewed(v.filter(x=>x&&typeof x.product_id==="string"&&typeof x.name==="string").slice(0,3));}catch{}},[]);
  useEffect(()=>{if(!open)return;const version=++sequence.current,c=new AbortController();setData(undefined);setActive(-1);setError("");setLoading(true);
    if(Array.from(value.trim()).length>100){setError("Use at most 100 characters.");setLoading(false);return;}
    const timer=setTimeout(()=>{const p=new URLSearchParams(filters);p.delete("page");p.delete("sort");if(value.trim())p.set("q",value.trim());else p.delete("q");
      fetch(`/api/catalog?${p}`,{signal:c.signal,cache:"no-store"}).then(async r=>{const b=await r.json();if(!r.ok)throw new Error(b.error?.message??"Suggestions unavailable.");if(sequence.current===version)setData(b);}).catch(e=>{if(e.name!=="AbortError"&&sequence.current===version)setError(e.message);}).finally(()=>{if(sequence.current===version)setLoading(false);});
    },250);return()=>{clearTimeout(timer);c.abort();};
  },[open,value,filters]);
  useEffect(()=>{const close=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setOpen(false);};document.addEventListener("pointerdown",close);return()=>document.removeEventListener("pointerdown",close);},[]);
  useEffect(()=>{if(active>=0)document.getElementById(`finder-${active}`)?.scrollIntoView({block:"nearest"});},[active]);
  const submit=(q:string)=>{onChange(q);onSubmit(q);setOpen(false);setActive(-1);};
  const clear=()=>{onChange("");setActive(-1);if(applied)onSubmit("");document.getElementById("catalog-search")?.focus();};
  const rememberProduct=(p:Suggestion)=>{const next=[{product_id:p.product_id,name:p.name,img:catalogImageSrc(p)??null,price:p.base_unit_price_vnd},...viewed.filter(v=>v.product_id!==p.product_id)].slice(0,3);setViewed(next);try{sessionStorage.setItem(VIEWED,JSON.stringify(next));}catch{}};
  const remember=()=>{if(value.trim())try{sessionStorage.setItem("weavelink-searches",JSON.stringify([value.trim(),...recent.filter(x=>x!==value.trim())].slice(0,5)));}catch{}};
  const href=(id:string)=>{const p=new URLSearchParams(filters);if(value.trim())p.set("q",value.trim());else p.delete("q");return `/products/${id}${p.size?`?${p}`:""}`;};
  const highlighted=(name:string)=>{const tokens=normalize(value).split(" ").flatMap(t=>[t,...(synonyms[t]??[])]).flatMap(t=>normalize(t).split(" "));return name.split(/(\s+)/).map((part,i)=>tokens.some(t=>t&&normalize(part).includes(t))?<mark key={i}>{part}</mark>:part);};
  return <div className="finder" ref={root} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setOpen(false);}}><label htmlFor="catalog-search">Search{new URLSearchParams(filters).get("category")?` · ${new URLSearchParams(filters).get("category")}`:""}</label><div className="finder-input"><input id="catalog-search" role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls="finder-list" aria-activedescendant={active>=0?`finder-${active}`:undefined} aria-describedby="finder-status" value={value} onFocus={()=>setOpen(true)} onChange={e=>{onChange(e.target.value);setOpen(true);setActive(-1);}} onKeyDown={e=>{
    if(e.key==="Escape"){e.preventDefault();setOpen(false);}
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();setOpen(true);const count=data?.suggestions.length??0;if(count)setActive(i=>(i+(e.key==="ArrowDown"?1:-1)+count)%count);}
    if(e.key==="Enter"){e.preventDefault();remember();if(active>=0&&data?.suggestions[active]){rememberProduct(data.suggestions[active]);}if(active>=0&&data?.suggestions[active])window.location.assign(href(data.suggestions[active].product_id));else submit(value);}
  }} placeholder="Try somi trang or polo den"/>{value&&<button type="button" className="finder-clear" aria-label="Clear search" onClick={clear}>×</button>}</div>
  {open&&<div className="finder-panel"><div className="finder-panel-head"><div id="finder-status" role="status" aria-live="polite">{loading?"Finding products…":error||`${data?.suggestion_total??data?.total??0} ${value.trim()?`${(data?.suggestion_total??0)===1?"product":"products"} for “${value}”`:'published products'}`}</div><button type="button" className="finder-close" aria-label="Close suggestions" onClick={()=>setOpen(false)}>×</button></div>
    {!!data?.ignored_terms?.length&&<p className="finder-ignored">Ignored: <strong>{data.ignored_terms.join(", ")}</strong> — not found in any product.</p>}
    {!value.trim()&&recent.length>0&&<div className="finder-group"><p className="finder-group-label">Recent searches</p><div className="finder-keywords">{recent.map(q=><button type="button" key={q} onClick={()=>submit(q)}>{q}</button>)}</div></div>}
    {!value.trim()&&!!data?.popular_keywords?.length&&<div className="finder-group"><p className="finder-group-label">Popular keywords</p><div className="finder-keywords">{data.popular_keywords.filter(q=>!recent.includes(q)).map(q=><button type="button" key={q} onClick={()=>submit(q)}>{q}</button>)}</div></div>}
    {!value.trim()&&viewed.length>0&&<div className="finder-group"><p className="finder-group-label">Recently viewed</p><div className="finder-list">{viewed.map(v=><a key={v.product_id} href={href(v.product_id)}>{v.img?<img src={v.img} alt=""/>:<span className="finder-image-empty"/>}<span><strong>{v.name}</strong></span><strong><small>From</small> {v.price.toLocaleString("vi-VN")} ₫</strong></a>)}</div></div>}
    {!value.trim()&&<p className="finder-group-label">Featured products</p>}
    {!!data?.suggestions.length&&<><div className="finder-reasons">{[...new Set(data.suggestions.flatMap(p=>p.match_reasons.map(r=>`${r.type}: ${r.label}`)))].map(r=><span key={r}>{r}</span>)}</div><p className="finder-hint">{value.trim()?"Scroll for more matches; use ↑ ↓ and Enter.":""}</p></>}
    <div id="finder-list" role="listbox" aria-label="Product suggestions" className={`finder-list ${value.trim()?"finder-scroll":""}`}>{data?.suggestions.filter(p=>value.trim()||!viewed.some(v=>v.product_id===p.product_id)).map((p,i)=><a role="option" aria-selected={i===active} tabIndex={-1} id={`finder-${i}`} key={p.product_id} href={href(p.product_id)} onClick={()=>{remember();rememberProduct(p);}} onMouseEnter={()=>setActive(i)} className={i===active?"finder-active":""}>{catalogImageSrc(p)?<img src={catalogImageSrc(p)} alt=""/>:<span className="finder-image-empty"/>}<span><strong>{highlighted(p.name)}</strong><small>{p.sku} · MOQ {p.min_order_quantity}</small><span className="finder-colors">{[...p.colors].sort((a,b)=>Number(p.match_reasons.some(r=>r.type==="colour"&&r.label===b))-Number(p.match_reasons.some(r=>r.type==="colour"&&r.label===a))).map(c=><span key={c} className={p.match_reasons.some(r=>r.type==="colour"&&r.label===c)?"matched-color":""}><i style={{background:swatch[c]??"#ddd"}}/>{c}</span>)}</span><small>{p.materials.join(" · ")}</small></span><strong><small>From</small> {p.base_unit_price_vnd.toLocaleString("vi-VN")} ₫</strong></a>)}</div>
    {data&&!data.suggestions.length&&<><p>No matching products.</p><p>{data.corrections.length?"Did you mean:":"Try a popular keyword:"}</p><div className="finder-keywords">{(data.corrections.length?data.corrections:data.popular_keywords).map(q=><button type="button" key={q} onClick={()=>submit(q)}>{q}</button>)}</div></>}
    <div className="finder-foot"><button type="button" onClick={()=>{remember();submit(value);}}>View all results</button></div>
  </div>}</div>;
}
