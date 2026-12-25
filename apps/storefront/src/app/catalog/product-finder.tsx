"use client";
import {Icon} from "@weavelink/auth/icon";
import {useEffect,useRef,useState} from "react";
import {normalize} from "../../lib/product-search";
import {synonyms} from "../../lib/search-config";
import {catalogLabel} from "../../../../../packages/domain/catalog/labels";
import {catalogImageSrc} from "../../lib/catalog-presentation";
type Suggestion={product_id:string;name:string;name_en?:string;sku:string;image_id:string|null;catalog_image_url?:string;colors:string[];materials:string[];base_unit_price_vnd:number;min_order_quantity:number;match_reasons:{type:string;label:string}[]};
type TaxonomyLabel={name_vi:string;name_en?:string};
type Result={tree?:TaxonomyLabel[];industries?:TaxonomyLabel[];materialNames?:Record<string,string>;suggestions:Suggestion[];total:number;suggestion_total?:number;corrections:string[];popular_keywords:string[];ignored_terms?:string[]};
const swatch:Record<string,string>={White:"#fff",Navy:"#263442",Black:"#1c1c1c",Grey:"#a3a8af",Burgundy:"#7a1f2b","Royal blue":"#2453a6",Yellow:"#f2c230",Orange:"#eb6e1f",Green:"#2e8b57","Khaki grey":"#6e7378"};
// Products opened from the finder in this browser session (no server tracking, S14 recent-search rule).
const englishKeywords: Record<string,string> = {"thun":"T-shirt","polo":"Polo","sơ mi":"Shirt","khoác":"Jacket","bảo hộ":"Workwear","nhà hàng":"Restaurant"};
type Viewed={product_id:string;name:string;name_en?:string;img:string|null;price:number};
const VIEWED="weavelink-viewed-products";
export function ProductFinder({value,applied,onChange,onSubmit,filters,categoryLabel,lang}:{categoryLabel:string;lang:"vi"|"en";value:string;applied:string;onChange:(v:string)=>void;onSubmit:(v:string)=>void;filters:string}) {
  const vi=lang==="vi";
  const text=(en:string,vn:string)=>vi?vn:en;
  const keyword=(q:string)=>vi?q:englishKeywords[q]??q;
  const [viewed,setViewed]=useState<Viewed[]>([]),[open,setOpen]=useState(false),[data,setData]=useState<Result>(),[error,setError]=useState(""),[loading,setLoading]=useState(false),[active,setActive]=useState(-1),[recent,setRecent]=useState<string[]>([]);
  const root=useRef<HTMLDivElement>(null),sequence=useRef(0);
  useEffect(()=>{try{const r=JSON.parse(sessionStorage.getItem("weavelink-searches")??"[]");if(Array.isArray(r))setRecent(r.filter(x=>typeof x==="string").slice(0,5));const v=JSON.parse(sessionStorage.getItem(VIEWED)??"[]");if(Array.isArray(v))setViewed(v.filter(x=>x&&typeof x.product_id==="string"&&typeof x.name==="string").slice(0,3));}catch{}},[]);
  useEffect(()=>{if(!open)return;const version=++sequence.current,c=new AbortController();setData(undefined);setActive(-1);setError("");setLoading(true);
    if(Array.from(value.trim()).length>100){setError(text("Use at most 100 characters.","Nhập tối đa 100 ký tự."));setLoading(false);return;}
    const timer=setTimeout(()=>{const p=new URLSearchParams(filters);p.delete("page");p.delete("sort");if(value.trim())p.set("q",value.trim());else p.delete("q");
      fetch(`/api/catalog?${p}`,{signal:c.signal,cache:"no-store"}).then(async r=>{const b=await r.json();if(!r.ok)throw new Error(text("Suggestions unavailable.","Không tải được gợi ý."));if(sequence.current===version)setData(b);}).catch(e=>{if(e.name!=="AbortError"&&sequence.current===version)setError(text("Suggestions unavailable.","Không tải được gợi ý."));}).finally(()=>{if(sequence.current===version)setLoading(false);});
    },250);return()=>{clearTimeout(timer);c.abort();};
  },[open,value,filters,lang]);
  useEffect(()=>{const close=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setOpen(false);};document.addEventListener("pointerdown",close);return()=>document.removeEventListener("pointerdown",close);},[]);
  useEffect(()=>{if(active>=0)document.getElementById(`finder-${active}`)?.scrollIntoView({block:"nearest"});},[active]);
  const submit=(q:string)=>{onChange(q);onSubmit(q);setOpen(false);setActive(-1);};
  const clear=()=>{onChange("");setActive(-1);if(applied)onSubmit("");document.getElementById("catalog-search")?.focus();};
  const rememberProduct=(p:Suggestion)=>{const next=[{product_id:p.product_id,name:p.name,name_en:p.name_en,img:catalogImageSrc(p)??null,price:p.base_unit_price_vnd},...viewed.filter(v=>v.product_id!==p.product_id)].slice(0,3);setViewed(next);try{sessionStorage.setItem(VIEWED,JSON.stringify(next));}catch{}};
  const remember=()=>{if(value.trim())try{sessionStorage.setItem("weavelink-searches",JSON.stringify([value.trim(),...recent.filter(x=>x!==value.trim())].slice(0,5)));}catch{}};
  const href=(id:string)=>{const p=new URLSearchParams(filters);if(value.trim())p.set("q",value.trim());else p.delete("q");return `/products/${id}${p.size?`?${p}`:""}`;};
  const displayName=(p:{name:string;name_en?:string})=>(lang==="en"?p.name_en:undefined)||p.name;
  const highlighted=(name:string)=>{const tokens=normalize(value).split(" ").flatMap(t=>[t,...(synonyms[t]??[])]).flatMap(t=>normalize(t).split(" "));return name.split(/(\s+)/).map((part,i)=>tokens.some(t=>t&&normalize(part).includes(t))?<mark key={i}>{part}</mark>:part);};
  const count=data?.suggestion_total??data?.total??0;
  const summary=value.trim()?text(`${count} ${count===1?"product":"products"} for “${value}”`,`${count} sản phẩm cho “${value}”`):text(`${count} published ${count===1?"product":"products"}`,`${count} sản phẩm đã xuất bản`);
  const taxonomy=[...data?.tree??[],...data?.industries??[]];
  const reasonTypes:Record<string,string>={colour:"Màu",category:"Danh mục",subcategory:"Danh mục con",industry:"Ngành",material:"Chất liệu",audience:"Đối tượng",style:"Kiểu dáng",feature:"Đặc điểm"};
  const localReason=(reason:{type:string;label:string})=>{
    const title=vi?reasonTypes[reason.type]??reason.type:reason.type==="colour"?"Colour":reason.type;
    const label=vi?reason.label:data?.materialNames?.[reason.label]??taxonomy.find(item=>item.name_vi===reason.label)?.name_en??catalogLabel(reason.label,lang);
    return `${title}: ${label}`;
  };
  return <div className="finder" ref={root} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setOpen(false);}}><label htmlFor="catalog-search">{text("Search","Tìm kiếm")}{categoryLabel&&<> · {categoryLabel}</>}</label><div className="finder-input"><input id="catalog-search" role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls="finder-list" aria-activedescendant={active>=0?`finder-${active}`:undefined} aria-describedby="finder-status" value={value} onFocus={()=>setOpen(true)} onChange={e=>{onChange(e.target.value);setOpen(true);setActive(-1);}} onKeyDown={e=>{
    if(e.key==="Escape"){e.preventDefault();setOpen(false);}
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();setOpen(true);const count=data?.suggestions.length??0;if(count)setActive(i=>(i+(e.key==="ArrowDown"?1:-1)+count)%count);}
    if(e.key==="Enter"){e.preventDefault();remember();if(active>=0&&data?.suggestions[active]){rememberProduct(data.suggestions[active]);}if(active>=0&&data?.suggestions[active])window.location.assign(href(data.suggestions[active].product_id));else submit(value);}
  }} placeholder={text("Try white shirt or black polo","Thử sơ mi trắng hoặc polo đen")}/>{value&&<button type="button" className="finder-clear" aria-label={text("Clear search","Xóa từ tìm kiếm")} onClick={clear}><Icon name="close" /></button>}</div>
  {open&&<div className="finder-panel"><div className="finder-panel-head"><div id="finder-status" role="status" aria-live="polite">{loading?text("Finding products…","Đang tìm sản phẩm…"):error||summary}</div><button type="button" className="finder-close" aria-label={text("Close suggestions","Đóng gợi ý")} onClick={()=>setOpen(false)}><Icon name="close" /></button></div>
    {!!data?.ignored_terms?.length&&<p className="finder-ignored">{text("Ignored","Đã bỏ qua")}: <strong>{data.ignored_terms.join(", ")}</strong> — {text("not found in any product.","không có trong sản phẩm nào.")}</p>}
    {!value.trim()&&recent.length>0&&<div className="finder-group"><p className="finder-group-label">{text("Recent searches","Tìm kiếm gần đây")}</p><div className="finder-keywords">{recent.map(q=><button type="button" key={q} onClick={()=>submit(q)}>{q}</button>)}</div></div>}
    {!value.trim()&&!!data?.popular_keywords?.length&&<div className="finder-group"><p className="finder-group-label">{text("Popular keywords","Từ khóa phổ biến")}</p><div className="finder-keywords">{data.popular_keywords.filter(q=>!recent.includes(keyword(q))).map(q=><button type="button" key={q} onClick={()=>submit(keyword(q))}>{keyword(q)}</button>)}</div></div>}
    {!value.trim()&&viewed.length>0&&<div className="finder-group"><p className="finder-group-label">{text("Recently viewed","Đã xem gần đây")}</p><div className="finder-list">{viewed.map(v=><a key={v.product_id} href={href(v.product_id)}>{v.img?<img src={v.img} alt=""/>:<span className="finder-image-empty"/>}<span><strong>{displayName(v)}</strong></span><strong><small>{text("From","Từ")}</small> {v.price.toLocaleString("vi-VN")} ₫</strong></a>)}</div></div>}
    {!value.trim()&&<p className="finder-group-label">{text("Featured products","Sản phẩm nổi bật")}</p>}
    {!!data?.suggestions.length&&<><div className="finder-reasons">{[...new Set(data.suggestions.flatMap(p=>p.match_reasons.map(localReason)))].map(r=><span key={r}>{r}</span>)}</div><p className="finder-hint">{value.trim()?text("Scroll for more matches; use ↑ ↓ and Enter.","Cuộn để xem thêm kết quả hoặc dùng ↑ ↓ và Enter."):""}</p></>}
    <div id="finder-list" role="listbox" aria-label={text("Product suggestions","Gợi ý sản phẩm")} className={`finder-list ${value.trim()?"finder-scroll":""}`}>{data?.suggestions.filter(p=>value.trim()||!viewed.some(v=>v.product_id===p.product_id)).map((p,i)=><a role="option" aria-selected={i===active} tabIndex={-1} id={`finder-${i}`} key={p.product_id} href={href(p.product_id)} onClick={()=>{remember();rememberProduct(p);}} onMouseEnter={()=>setActive(i)} className={i===active?"finder-active":""}>{catalogImageSrc(p)?<img src={catalogImageSrc(p)} alt=""/>:<span className="finder-image-empty"/>}<span><strong>{highlighted(displayName(p))}</strong><small>{p.sku} · {text("MOQ","Tối thiểu")} {p.min_order_quantity}</small><span className="finder-colors">{[...p.colors].sort((a,b)=>Number(p.match_reasons.some(r=>r.type==="colour"&&r.label===b))-Number(p.match_reasons.some(r=>r.type==="colour"&&r.label===a))).map(c=><span key={c} className={p.match_reasons.some(r=>r.type==="colour"&&r.label===c)?"matched-color":""}><i style={{background:swatch[c]??"#ddd"}}/>{c}</span>)}</span><small>{p.materials.map(m=>lang==="en"?data.materialNames?.[m]??m:m).join(" · ")}</small></span><strong><small>{text("From","Từ")}</small> {p.base_unit_price_vnd.toLocaleString("vi-VN")} ₫</strong></a>)}</div>
    {data&&!data.suggestions.length&&<><p>{text("No matching products.","Không tìm thấy sản phẩm phù hợp.")}</p><p>{data.corrections.length?text("Did you mean","Bạn có muốn tìm") : text("Try a popular keyword","Thử từ khóa phổ biến")}</p><div className="finder-keywords">{(data.corrections.length?data.corrections:data.popular_keywords.map(keyword)).map(q=><button type="button" key={q} onClick={()=>submit(q)}>{q}</button>)}</div></>}
    <div className="finder-foot"><button type="button" onClick={()=>{remember();submit(value);}}>{text("View all results","Xem tất cả kết quả")}</button></div>
  </div>}</div>;
}
