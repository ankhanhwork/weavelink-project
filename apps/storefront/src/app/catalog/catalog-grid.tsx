"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import type { CSSProperties, FormEvent, KeyboardEvent, MouseEvent } from "react";
import { Breadcrumbs } from "../breadcrumbs";
import { Seam } from "../home/seam";
import { contact } from "../home/content";
import { copy as homeCopy } from "../home/copy";
import { ProductFinder } from "./product-finder";
import { catalogCopy, type Lang } from "./copy";

type Product = {subcategory?:string|null;style_name?:string;variant_count?:number;price_from?:number;price_best?:number;best_qty?:number;style_materials?:string[];product_id:string; name:string; sku:string; category:string; category_code?:string; branch:string; base_unit_price_vnd:number; min_order_quantity:number; sizes:string[]; materials:string[]; colors?:string[]; image_id:string|null;image_is_demo:boolean;catalog_image_url?:string};
type TreeNode = {code:string;parent_code:string|null;name_vi:string;name_en?:string;count:number};
type Results = {products:Product[]; total:number; page:number; pageSize:number; categories:string[]; sizes:string[]; colors:string[];materials:string[];facets:Record<"categories"|"sizes"|"colors"|"materials"|"prints",Record<string,number>>;tree:TreeNode[];industries:{code:string;name_vi:string;name_en?:string;count:number}[];ignored_terms:string[]};
const printNames:Record<string,string>={dtg:"DTG",screen_print:"Screen print",vinyl:"Heat-transfer vinyl",sublimation:"Sublimation",embroidery:"Embroidery"};
const swatch:Record<string,string>={White:"#fff",Navy:"#263442",Black:"#1c1c1c",Grey:"#a3a8af",Burgundy:"#7a1f2b","Royal blue":"#2453a6",Yellow:"#f2c230",Orange:"#eb6e1f",Green:"#2e8b57","Khaki grey":"#6e7378"};
const KEYS=["category","cat","sub","industry","audience","print","sort","q","size","color","material","min_price","max_price"] as const;
const fmt=(n:number)=>new Intl.NumberFormat("vi-VN").format(n);
const imageOf=(p:Product)=>p.catalog_image_url??(p.image_id?`/api/catalog/images/${p.image_id}`:undefined);
const delay=(i:number)=>({"--i":i}) as CSSProperties;
const plain=(e:MouseEvent)=>!(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0);

export function CatalogGrid({lang}:{lang:Lang}) {
  const t=catalogCopy(lang), help=homeCopy(lang).end.contact, phone=contact.phones[0];
  const name=(n?:{name_vi:string;name_en?:string})=>n?(lang==="en"?n.name_en??n.name_vi:n.name_vi):"";
  const [data,setData]=useState<Results|null>(null);
  const [base,setBase]=useState<Results|null>(null);
  const [message,setMessage]=useState("");
  const [query,setQuery]=useState("");
  const [search,setSearch]=useState("");
  const [sortChosen,setSortChosen]=useState(false);
  const [filtersHidden,setFiltersHidden]=useState(false);
  const [v,setV]=useState<Record<string,string>>({});
  const pending=useRef<AbortController|null>(null);
  const sync=(params:URLSearchParams)=>{const next:Record<string,string>={};for(const k of KEYS)next[k]=params.get(k)??"";next.category||=params.get("scope")??"";next.sort||=next.q?"relevance":"name";setV(next);setSearch(next.q);setQuery(params.toString());};
  useEffect(()=>{
    const params=new URLSearchParams(window.location.search);
    sync(params);setSortChosen(params.has("sort"));load(params);
    // The unfiltered catalogue, once: hero figures and the category tiles' pictures stay put while filters change.
    const c=new AbortController();
    fetch("/api/catalog?view=styles&page_size=100",{signal:c.signal}).then(r=>r.ok?r.json():null).then(r=>r&&setBase(r)).catch(()=>{});
    return ()=>{c.abort();pending.current?.abort();};
  },[]);
  // Results reload in place (no page navigation), so typing and filtering keep focus and scroll.
  function load(params:URLSearchParams){
    pending.current?.abort();const c=new AbortController();pending.current=c;setMessage("");
    const request=new URLSearchParams(params);request.set("view","styles");
    fetch(`/api/catalog?${request}`,{signal:c.signal})
      .then(async response=>{ const result=await response.json(); if(!response.ok) throw new Error(result.error?.message??"Catalog unavailable."); setData(result); })
      .catch(error=>{if(error.name!=="AbortError")setMessage(error.message);});
  }
  // S14 (2026-11-23): every filter applies as soon as it changes; a price applies when the field is left or Enter is pressed.
  function go(over:Record<string,string>={}) {
    const q=new URLSearchParams(query).get("q")??"";
    const values:Record<string,string>={...v,q,...over};
    const params=new URLSearchParams(); for(const k of KEYS) if(values[k])params.set(k,values[k]);
    if(!sortChosen&&!("sort" in over)){if(values.q)params.set("sort","relevance");else params.delete("sort");}
    if(params.get("sort")==="name")params.delete("sort");
    window.history.replaceState(null,"",`/catalog${params.size?`?${params}`:""}${window.location.hash}`);
    sync(params);load(params);
  }
  // S14: typing only shows Product Finder suggestions; Enter, "View all results", a keyword chip or clear runs the grid search.
  function runSearch(value:string){const q=value.trim();setSearch(q);go({q,...(sortChosen?{}:{sort:q?"relevance":"name"})});}
  function apply(event:FormEvent<HTMLFormElement>){event.preventDefault();runSearch(search);}
  const active=[...new URLSearchParams(query).entries()].filter(([k,val])=>t.chip[k]&&val&&k!=="sort");
  const label=(k:string,val:string)=>k==="cat"||k==="sub"?name(data?.tree.find(c=>c.code===val))||val:k==="industry"?name(data?.industries.find(i=>i.code===val))||val:k==="print"?printNames[val]??val:k==="audience"?t.genders[val]??val:val;
  const href=(over:Record<string,string>)=>{const p=new URLSearchParams(query);p.delete("page");p.delete("scope");for(const [k,val] of Object.entries(over)){if(val)p.set(k,val);else p.delete(k);}return `/catalog${p.size?`?${p}`:""}`;};
  const pick=(over:Record<string,string>)=>(e:MouseEvent)=>{if(!plain(e))return;e.preventDefault();go(over);};
  const priceKey=(e:KeyboardEvent<HTMLInputElement>)=>{if(e.key==="Enter"){e.preventDefault();go();}};
  const priceBlur=(key:string)=>{if((v[key]??"")!==(new URLSearchParams(query).get(key)??""))go();};
  function pageHref(page:number){const params=new URLSearchParams(query);params.set("page",String(page));return `/catalog?${params}`;}

  const tree=(base??data)?.tree??[], tops=tree.filter(c=>!c.parent_code);
  const all=base?.products??[], picture=(code:string)=>{const p=all.find(x=>x.category_code===code&&imageOf(x));return p&&imageOf(p);};
  const current=tree.find(c=>c.code===(v.sub||v.cat)), openTop=tops.find(top=>top.code===v.cat||tree.some(c=>c.code===v.sub&&c.parent_code===top.code));
  const heading=current?name(current):v.category||t.all;
  const lowest=all.length?Math.min(...all.map(p=>p.price_from??p.base_unit_price_vnd)):null, moq=all.length?Math.min(...all.map(p=>p.min_order_quantity)):null;
  // The help card fills the grid: on a laptop it spans the cells the last row would leave empty, so it becomes a wide band
  // after the second row when the products divide evenly.
  const products=data?.products??[], cols=filtersHidden?4:3, span=cols-(products.length%cols), helpAt=Math.min(cols*2,products.length), wide=span>1;
  const spanClass=["","","xl:col-span-2","xl:col-span-3","xl:col-span-4"][span];
  const pages=data?Math.max(1,Math.ceil(data.total/data.pageSize)):1;

  return <>
    {/* HERO — the title, the search and three live figures on the homepage's deep blue; a dashed thread closes it. */}
    <section className="bg-deep grain relative z-[5] isolate text-paper">
      <div className="mx-auto max-w-7xl px-6 pt-4 pb-32 md:px-12">
        <div className="cat-crumbs"><Breadcrumbs trail={[[t.crumb]]} /></div>
        <div className="mt-8 grid items-end gap-12 lg:grid-cols-[1.15fr_1fr]">
          <div className="flex flex-col gap-6">
            {/* S14 element 1: the screen heading is "Product Catalog"; the large line below is display copy. */}
            <h1 className="m-0 flex items-center gap-3 font-mono text-xs font-normal tracking-[.2em] text-thread uppercase"><span aria-hidden="true" className="h-px w-10 bg-thread" />{t.kicker}</h1>
            <p className={`${lang==="vi"?"text-[clamp(2.4rem,3.5vw,3.25rem)] leading-[1.08] lg:whitespace-nowrap":"text-[clamp(3rem,5.4vw,5rem)] leading-[.98]"} font-extrabold tracking-[-.05em]`}>
              <span className="block overflow-hidden pb-1"><span className="rise block">{t.title[0]}</span></span>
              <span className="cat-glow glow-strong block pb-2">{t.title[1]}</span>
            </p>
            <p className="max-w-[34rem] text-lg leading-relaxed text-paper/80">{t.lead}</p>
          </div>
          <div className="flex flex-col gap-7">
            <form className="catalog-search cat-search" role="search" onSubmit={apply}>
              <p aria-hidden="true" className="mb-3 font-mono text-xs tracking-[.2em] text-paper/70 uppercase">{t.searchLabel}</p>
              <ProductFinder value={search} applied={new URLSearchParams(query).get("q")??""} onSubmit={runSearch} onChange={setSearch} filters={new URLSearchParams(Object.fromEntries(Object.entries({category:v.category??""}).filter(([,x])=>x))).toString()}/>
            </form>
            <dl className="grid grid-cols-3 gap-5 border-t border-paper/15 pt-6">
              <div className="flex flex-col gap-1"><dt className="order-2 text-xs text-paper/70">{t.stats.styles}</dt><dd className="m-0 flex items-center gap-3 text-3xl font-extrabold">{base?base.total:"—"}
                <span aria-hidden="true" className="flex -space-x-3">{all.slice(0,3).map(p=><img key={p.product_id} src={imageOf(p)} alt="" width="36" height="36" className="size-9 rounded-full border-2 border-midnight bg-paper object-contain p-0.5" />)}</span></dd></div>
              <div className="flex flex-col gap-1"><dt className="order-2 text-xs text-paper/70">{t.stats.moq}</dt><dd className="m-0 text-3xl font-extrabold">{moq??"—"}</dd></div>
              <div className="flex flex-col gap-1"><dt className="order-2 text-xs text-paper/70">{t.stats.from}</dt><dd className="m-0 text-3xl font-extrabold">{lowest!==null?<>{fmt(lowest)}<span className="text-lg"> ₫</span></>:"—"}</dd></div>
            </dl>
          </div>
        </div>
      </div>
      <Seam color="#F5F6FC" below />
    </section>

    {/* CATEGORIES — one picture tile per level-1 category (MFG-04 5.6.1); the open category shows its types. */}
    <section aria-label={t.categories} className="cat-ui relative mx-auto max-w-7xl px-6 pt-6 md:px-12">
      <p className="mb-4 font-mono text-xs tracking-[.2em] text-dony uppercase">{t.categories}</p>
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {[{code:"",label:t.all,count:base?.total??data?.total??0,img:undefined as string|undefined},...tops.map(c=>({code:c.code,label:name(c),count:c.count,img:picture(c.code)}))].map((c,i)=>{
          const on=c.code?openTop?.code===c.code:!v.cat&&!v.sub&&!v.category;
          return <li key={c.code||"all"} className="cat-tile" style={delay(i)}>
            <a href={href({cat:c.code,sub:"",category:""})} onClick={pick({cat:c.code,sub:"",category:""})} aria-current={on?"page":undefined}
              className={`tile group flex h-full flex-col items-center gap-2.5 text-center no-underline ${on?"is-on text-dony":"text-ink"}`}>
              {/* A round fabric patch: on hover a dashed stitch circles it; the open category sits on a Dony-blue disc stitched in yellow. */}
              <span className="relative mb-1 block aspect-square w-full max-w-[9.25rem]">
                <span aria-hidden="true" className="tile-disc absolute inset-0 rounded-full bg-dony shadow-[0_18px_34px_-16px_#0000FE]" />
                <svg viewBox="0 0 100 100" aria-hidden="true" className="tile-ring absolute inset-0 size-full"><circle cx="50" cy="50" r="45.5" fill="none" strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" /></svg>
                <span className="tile-photo absolute inset-[11%] grid place-items-center overflow-hidden rounded-full bg-[radial-gradient(75%_70%_at_50%_35%,#FFFFFF,#E3E7F6)] shadow-[0_14px_26px_-16px_#0B1030aa]">
                  {c.img?<img src={c.img} alt="" loading="lazy" className="size-full object-cover transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-110" />
                    :<svg viewBox="0 0 48 48" aria-hidden="true" className="size-11 fill-none stroke-dony stroke-2"><rect x="6" y="6" width="15" height="15" rx="4" /><rect x="27" y="6" width="15" height="15" rx="4" /><rect x="6" y="27" width="15" height="15" rx="4" /><rect x="27" y="27" width="15" height="15" rx="4" className="fill-thread stroke-ink" /></svg>}
                </span>
              </span>
              <span className="text-sm leading-tight font-bold">{c.label}</span>
              <span className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] transition-colors ${on?"bg-thread text-ink":"bg-paper text-ink-muted group-hover:text-ink"}`}>{t.styles(c.count)}</span>
            </a>
          </li>;
        })}
      </ul>
      {openTop&&tree.some(c=>c.parent_code===openTop.code)&&<nav aria-label={t.types} className="mt-4 flex flex-wrap items-center gap-2">
        <span className="mr-1 font-mono text-xs tracking-[.15em] text-ink-muted uppercase">{t.types}</span>
        {[{code:"",label:t.all,count:openTop.count},...tree.filter(c=>c.parent_code===openTop.code).map(c=>({code:c.code,label:name(c),count:c.count}))].map(c=>{
          const on=c.code?v.sub===c.code:!v.sub;
          return <a key={c.code||"all"} href={href(c.code?{cat:"",sub:c.code}:{cat:openTop.code,sub:""})} onClick={pick(c.code?{cat:"",sub:c.code}:{cat:openTop.code,sub:""})} aria-current={on?"page":undefined}
            className={`inline-flex min-h-9 items-center gap-2 rounded-full px-4 text-sm font-bold no-underline transition-colors ${on?"bg-ink text-paper":"bg-paper text-ink ring-1 ring-ink/10 hover:ring-dony"}`}>{c.label}<span className={`font-mono text-[11px] ${on?"text-thread":"text-ink-muted"}`}>{c.count}</span></a>;
        })}
      </nav>}
    </section>

    <div className={`mx-auto grid max-w-7xl items-start gap-10 px-6 pt-12 pb-28 md:px-12 ${filtersHidden?"":"lg:grid-cols-[15.5rem_minmax(0,1fr)]"}`}>
      {/* FILTERS — Industry, Gender, Material and price only (S14 review 2); each applies at once. */}
      {!filtersHidden&&<form aria-label={t.filters} onSubmit={apply} className="cat-ui flex flex-col gap-7 rounded-3xl bg-paper p-6 ring-1 ring-ink/6 lg:sticky lg:top-6">
        <div className="flex items-center justify-between gap-3 border-b border-ink/10 pb-4">
          <p className="flex items-center gap-2 text-lg font-extrabold">{t.filters}{active.length>0&&<span className="grid size-6 place-items-center rounded-full bg-thread text-xs text-ink">{active.length}</span>}</p>
          <a href="/catalog" className="text-sm font-bold text-dony underline-offset-4 hover:underline">{t.clear}</a>
        </div>
        {data&&data.industries.length>0&&<fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-xs font-extrabold tracking-[.12em] uppercase">{t.industry}</legend>
          <div className="flex flex-wrap gap-1.5">
            {[{code:"",label:t.allIndustries,count:undefined as number|undefined},...data.industries.map(i=>({code:i.code,label:name(i),count:i.count}))].map(i=>
              <button key={i.code||"all"} type="button" aria-pressed={(v.industry??"")===i.code} onClick={()=>go({industry:i.code})}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-colors ${(v.industry??"")===i.code?"bg-dony text-paper":"bg-mist text-ink hover:bg-[#dfe3f5]"}`}>{i.label}{i.count!==undefined&&<span className="font-mono text-[10px] opacity-70">{i.count}</span>}</button>)}
          </div>
        </fieldset>}
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-xs font-extrabold tracking-[.12em] uppercase">{t.gender}</legend>
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-mist p-1">
            {["","male","female","unisex"].map(g=><button key={g||"all"} type="button" aria-pressed={(v.audience??"")===g} onClick={()=>go({audience:g})}
              className={`min-h-9 rounded-xl px-2 text-[13px] font-bold transition-colors ${(v.audience??"")===g?"bg-ink text-paper shadow":"text-ink hover:bg-paper"}`}>{t.genders[g]}</button>)}
          </div>
        </fieldset>
        {data&&data.materials.length>0&&<fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-xs font-extrabold tracking-[.12em] uppercase">{t.material}</legend>
          <div className="flex flex-col gap-1">
            {["",...data.materials].map(m=><button key={m||"all"} type="button" aria-pressed={(v.material??"")===m} onClick={()=>go({material:m})}
              className="group flex min-h-9 items-center gap-3 rounded-xl px-2 text-left text-sm font-semibold text-ink hover:bg-mist">
              <span aria-hidden="true" className={`grid size-4 shrink-0 place-items-center rounded-full border-2 ${(v.material??"")===m?"border-dony":"border-ink/30"}`}>{(v.material??"")===m&&<span className="size-2 rounded-full bg-dony" />}</span>{m||t.allMaterials}</button>)}
          </div>
        </fieldset>}
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-xs font-extrabold tracking-[.12em] uppercase">{t.price}</legend>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <input type="number" min="0" step="1000" inputMode="numeric" aria-label={t.minLabel} placeholder={t.min} value={v.min_price??""} onChange={e=>setV(x=>({...x,min_price:e.target.value}))} onBlur={()=>priceBlur("min_price")} onKeyDown={priceKey} className="m-0 min-h-10 w-full min-w-0 rounded-xl border border-ink/15 bg-paper-alt px-3 py-2 text-sm text-ink focus:border-dony" />
            <span aria-hidden="true" className="text-ink-muted">–</span>
            <input type="number" min="0" step="1000" inputMode="numeric" aria-label={t.maxLabel} placeholder={t.max} value={v.max_price??""} onChange={e=>setV(x=>({...x,max_price:e.target.value}))} onBlur={()=>priceBlur("max_price")} onKeyDown={priceKey} className="m-0 min-h-10 w-full min-w-0 rounded-xl border border-ink/15 bg-paper-alt px-3 py-2 text-sm text-ink focus:border-dony" />
          </div>
        </fieldset>
      </form>}

      <div className="cat-ui min-w-0">
        {/* TOOLBAR — what is shown, then sort (top right, S14 review 2), Dony AI and the filter switch. */}
        <div className="flex flex-wrap items-end justify-between gap-5 border-b border-ink/10 pb-5">
          <div>
            <p className="font-mono text-xs tracking-[.2em] text-dony uppercase">{t.results}</p>
            <h2 className="mt-1 text-[2.4rem] leading-none font-extrabold tracking-[-.04em]">{heading}{data&&<sup className="ml-1.5 align-super text-base font-bold text-dony">{data.total}</sup>}</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button type="button" onClick={()=>window.dispatchEvent(new CustomEvent("dony-compare"))} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-ink px-4 text-sm font-bold text-paper transition-[translate,box-shadow] hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-10px_#0000FE]"><span aria-hidden="true" className="text-thread">✦</span>{t.ai}</button>
            <label className="inline-flex min-h-10 items-center gap-2 rounded-full bg-paper pr-2 pl-4 text-sm font-semibold ring-1 ring-ink/10">{t.sort}
              <select value={v.sort||"name"} onChange={e=>{setSortChosen(true);go({sort:e.target.value});}} className="cursor-pointer border-0 bg-transparent py-2 pr-1 text-sm font-bold text-ink">
                {search.trim()&&<option value="relevance">{t.sorts.relevance}</option>}{["name","created_at","unit_price_vnd","price_desc"].map(s=><option key={s} value={s}>{t.sorts[s]}</option>)}
              </select></label>
            <button type="button" aria-pressed={filtersHidden} onClick={()=>setFiltersHidden(x=>!x)} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-paper px-4 text-sm font-bold text-ink ring-1 ring-ink/10 hover:ring-dony">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 fill-none stroke-current stroke-2"><path d="M4 6h16M7 12h10M10 18h4" /></svg>{filtersHidden?t.show:t.hide}</button>
          </div>
        </div>

        {active.length>0&&<ul aria-label={t.active} className="mt-4 flex flex-wrap gap-2">{active.map(([k,val])=><li key={k}>
          <a href={href({[k]:""})} onClick={pick({[k]:""})} aria-label={t.remove(`${t.chip[k]}: ${label(k,val)}`)} className="inline-flex min-h-8 items-center gap-2 rounded-full bg-thread px-3 text-[13px] font-bold text-ink no-underline transition-transform hover:-translate-y-0.5">{t.chip[k]}: {label(k,val)} <span aria-hidden="true" className="text-base leading-none">×</span></a></li>)}</ul>}
        {message&&<p role="alert" className="mt-6 rounded-2xl bg-[#FDECEC] p-4 text-sm text-err">{message} <a href="/catalog" className="font-bold">{t.retry}</a></p>}
        {data&&data.ignored_terms?.length>0&&<p role="status" className="catalog-ignored mt-4">{t.ignored(data.ignored_terms.join(", "),data.ignored_terms.length>1)}</p>}
        {data&&<p aria-live="polite" className="mt-4 mb-6 text-sm text-ink-muted">{t.showing(products.length,data.total)}</p>}

        {!data&&!message&&<div role="status" aria-label={t.loading} className={`mt-6 grid gap-6 sm:grid-cols-2 ${filtersHidden?"xl:grid-cols-4":"xl:grid-cols-3"}`}>{Array.from({length:6},(_,i)=><div key={i} className="h-[30rem] animate-pulse rounded-[1.75rem] bg-paper ring-1 ring-ink/5" />)}</div>}

        {data&&(products.length===0
          ?<div className="flex flex-col items-center gap-4 rounded-[1.75rem] bg-paper px-6 py-20 text-center ring-1 ring-ink/5">
            <svg viewBox="0 0 120 40" aria-hidden="true" className="w-40"><path d="M2 20 C 22 2, 38 38, 60 20 S 98 2, 118 20" fill="none" stroke="#FFF110" strokeWidth="3" strokeDasharray="8 6" strokeLinecap="round" className="seam-thread" /><circle cx="60" cy="20" r="6" fill="#0000FE" /></svg>
            <p className="text-2xl font-extrabold">{t.empty}</p><p className="text-ink-muted">{t.emptyHint}</p>
            <a href="/catalog" className="mt-2 inline-flex min-h-11 items-center rounded-full bg-ink px-6 font-bold text-paper no-underline">{t.clear}</a></div>
          :<ul key={query} className={`grid gap-6 sm:grid-cols-2 ${filtersHidden?"xl:grid-cols-4":"xl:grid-cols-3"}`}>
            {products.map((p,i)=><Fragment key={p.product_id}>
              {i===helpAt&&helpTile()}
              {card(p,i,`/products/${p.product_id}${query?`?${query}`:""}`)}
            </Fragment>)}
            {helpAt===products.length&&helpTile()}
          </ul>)}

        {data&&pages>1&&<nav aria-label={t.pages} className="mt-12 flex items-center justify-center gap-3">
          {data.page>1&&<a href={pageHref(data.page-1)} className="inline-flex min-h-11 items-center rounded-full bg-paper px-5 font-bold text-ink no-underline ring-1 ring-ink/10 hover:ring-dony">← {t.prev}</a>}
          <span className="font-mono text-sm text-ink-muted">{t.page(data.page,pages)}</span>
          {data.page<pages&&<a href={pageHref(data.page+1)} className="inline-flex min-h-11 items-center rounded-full bg-ink px-5 font-bold text-paper no-underline">{t.next} →</a>}
        </nav>}
      </div>
    </div>
  </>;

  // Plain render functions, not components: a component declared in here would remount every card on each keystroke.
  function card(p:Product,i:number,href:string) {
    const img=imageOf(p), price=p.price_from??p.base_unit_price_vnd, colours=p.colors??[];
    return <li className="cat-card group relative flex flex-col overflow-hidden rounded-[1.75rem] bg-paper ring-1 ring-ink/5 shadow-[0_18px_40px_-30px_#0B103066] transition-[translate,box-shadow] duration-500 ease-[cubic-bezier(.16,1,.3,1)] hover:-translate-y-1.5 hover:shadow-[0_34px_60px_-30px_#0000FE66]" style={delay(i)}>
      <div className="relative m-2 mb-0 aspect-[1/1.02] overflow-hidden rounded-[1.4rem] bg-[radial-gradient(80%_70%_at_50%_38%,#FFFFFF,#E4E8F6)]">
        {img?<img src={img} alt={p.style_name??p.name} loading={i<3?"eager":"lazy"} className="absolute inset-0 size-full object-cover transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.07] group-hover:-rotate-2" />
          :<span className="absolute inset-0 grid place-items-center text-sm text-ink-muted">{t.noImage}</span>}
        <span className="absolute top-3 left-3 max-w-[58%] truncate rounded-full bg-paper/90 px-3 py-1 text-[11px] font-bold tracking-wide text-ink uppercase backdrop-blur">{p.subcategory??p.category}</span>
        <span className="absolute top-3 right-3 rounded-full bg-thread px-3 py-1 text-[11px] font-extrabold whitespace-nowrap text-ink">{t.moq(p.min_order_quantity)}</span>
        <span aria-hidden="true" className="absolute inset-x-3 bottom-3 flex translate-y-[140%] items-center justify-between rounded-full bg-dony px-5 py-2.5 text-sm font-bold text-paper transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] group-focus-within:translate-y-0 group-hover:translate-y-0">{t.view}<span className="text-thread">→</span></span>
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-5 pt-4">
        <div className="flex flex-col gap-1">
          <h3 className="text-lg leading-snug font-extrabold tracking-[-.02em]"><a href={href} className="text-ink no-underline after:absolute after:inset-0 after:z-[2] after:content-[''] focus-visible:outline-none">{p.style_name??p.name}</a></h3>
          <span className="font-mono text-[10px] tracking-wide text-ink-muted">{p.sku}</span>
        </div>
        <p className="text-sm leading-relaxed text-ink-muted">{(p.style_materials??p.materials).join(" · ")||"—"}</p>
        <div className="flex items-center justify-between gap-3 text-xs text-ink-muted">
          <span><span className="sr-only">{t.sizes}: </span><span className="font-mono">{p.sizes.join(" · ")||"—"}</span></span>
          {colours.length>0&&<ul aria-label={t.colours} className="flex -space-x-1">{colours.map(c=><li key={c} title={c} className="size-4 rounded-full border border-ink/25 ring-2 ring-paper" style={{background:swatch[c]??"#ddd"}}><span className="sr-only">{c}</span></li>)}</ul>}
        </div>
        <div className="mt-auto pt-4 [border-top:1.5px_dashed_#0B103026]">
          <div>
            <p className="text-[11px] font-bold tracking-[.15em] text-ink-muted uppercase">{t.from}</p>
            <p className="text-2xl font-extrabold tracking-[-.03em] whitespace-nowrap">{fmt(price)} ₫<span className="ml-1 text-xs font-semibold tracking-normal text-ink-muted">{t.per}</span></p>
            {p.price_best!==undefined&&p.best_qty!==undefined&&p.price_best<price&&<p className="mt-0.5 text-xs text-ink-muted">{t.best(fmt(p.price_best),p.best_qty)}</p>}
          </div>
        </div>
      </div>
    </li>;
  }

  // "Let Dony help": a stitched fabric patch with a real photo of Dony's team, and the contact link as a swinging hang tag.
  function helpTile() {
    const c=homeCopy(lang).contact, [before,key,after]=t.help;
    return <li className={`cat-card bg-deep grain relative isolate overflow-hidden rounded-[1.75rem] text-paper ${spanClass} ${wide?"xl:grid xl:grid-cols-[1.1fr_1fr]":""}`} style={delay(helpAt)}>
      <span aria-hidden="true" className="patch-stitch pointer-events-none absolute inset-3 z-[2] rounded-[1.25rem]" />
      <div className={`relative z-[1] flex flex-col gap-5 p-9 ${wide?"xl:py-14 xl:pr-6 xl:pl-14":""}`}>
        <p className="flex items-center gap-3 font-mono text-xs tracking-[.2em] text-thread uppercase">
          <svg viewBox="0 0 40 12" aria-hidden="true" className="h-3 w-10 fill-none stroke-thread stroke-[1.5]"><path d="M1 6h30" /><ellipse cx="34" cy="6" rx="5" ry="2.4" /><path d="M1 6c3-4 6 4 9 0" className="stroke-paper/60" /></svg>{help.kicker}</p>
        <h3 className={`text-[1.9rem] leading-[1.1] font-extrabold tracking-[-.035em] ${wide?"xl:text-[2.9rem]":""}`}>{before}<span className="relative inline-block text-thread">{key}<svg viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true" className="absolute -bottom-2.5 left-0 h-3.5 w-full overflow-visible"><path d="M2 12 C 40 2, 70 18, 100 10 S 160 3, 198 12" fill="none" stroke="#FFF110" strokeWidth="3" strokeDasharray="7 6" strokeLinecap="round" vectorEffect="non-scaling-stroke" className="seam-thread" /></svg></span>{after}</h3>
        <p className="max-w-md text-paper/80">{help.text}</p>
        <div className="mt-1">
          <p className="mb-2.5 text-xs font-bold tracking-[.12em] text-paper/60 uppercase">{c.prepTitle}</p>
          <ol className="flex flex-wrap gap-2">{c.prep.map(([title],i)=><li key={title} className="inline-flex items-center gap-2 rounded-full bg-paper/10 py-1 pr-3.5 pl-1 text-sm font-semibold ring-1 ring-paper/15 backdrop-blur"><span className="grid size-6 place-items-center rounded-full bg-thread font-mono text-[11px] font-bold text-ink">{i+1}</span>{title}</li>)}</ol>
        </div>
        <a href={`tel:${phone.number}`} className="mt-1 w-fit text-paper/80 no-underline hover:text-thread">{t.orCall} <span className="text-lg font-extrabold text-paper">{phone.display}</span> <span className="text-sm text-paper/60">· {help.hotline}</span></a>
      </div>
      <div className={`relative min-h-[22rem] ${wide?"xl:min-h-0":""}`}>
        <figure className="absolute top-10 right-10 bottom-10 left-10 rotate-[2.5deg] overflow-hidden rounded-2xl border-[6px] border-paper shadow-[0_34px_60px_-24px_#000] transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] hover:rotate-0">
          <img src="/images/dony/factory-floor.webp" alt={t.photoAlt} width="1231" height="924" loading="lazy" decoding="async" className="size-full object-cover" />
        </figure>
        <div className="hang-tag absolute top-0 left-2 z-[3] w-56">
          <span aria-hidden="true" className="absolute -top-8 left-1/2 h-[8.4rem] w-0.5 -translate-x-1/2 bg-[repeating-linear-gradient(#FFFFFFcc_0_6px,transparent_6px_10px)]" />
          <a href="/contact" className="group relative mt-20 block bg-thread px-6 pt-11 pb-5 text-ink no-underline shadow-[0_26px_40px_-18px_#000] [clip-path:polygon(20%_0,80%_0,100%_18%,100%_100%,0_100%,0_18%)]">
            <span aria-hidden="true" className="absolute top-3.5 left-1/2 size-4 -translate-x-1/2 rounded-full bg-abyss ring-[3px] ring-ink/15" />
            <span className="block font-mono text-[10px] tracking-[.2em] uppercase opacity-70">{t.tagTop}</span>
            <span className="mt-1.5 flex items-center justify-between gap-3 text-[1.6rem] leading-tight font-extrabold tracking-[-.03em]">{help.cta}<span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1.5">→</span></span>
            <span aria-hidden="true" className="mt-3 block pt-2 font-mono text-[10px] tracking-[.15em] uppercase opacity-70 [border-top:1.5px_dashed_#0B103059]">WeaveLink × Dony</span>
          </a>
        </div>
      </div>
    </li>;
  }
}
