"use client";
import {useEffect,useState} from "react";
import type {ReactNode} from "react";
import {priceSummary} from "../../../../../../../packages/domain/catalog/pricing";
import type {Shape} from "../../../../../../../packages/domain/design/shapes";
import {PrintShapes,proposal} from "../../../admin/products/print-shapes";

type Side="Front"|"Back";
type Photo={material:string;color:string;side:string;asset_id:string;frame:{origin:number[];u:number[];v:number[]}|null};
type Product={name:string;sku:string;category:string;branch:string;sub_type:string;description:string;keywords:string;subcategory_code:string|null;subcategory:string|null;audience:string|null;collar_style:string;sleeve_style:string;industries:string[];
  min_order_quantity:number;max_units_per_order:number;tiers:{quantity_from:number;quantity_to:number|null;unit_price_vnd:number}[];sizes:string[];colors:string[];
  materials:{id:string;label:string;option_surcharge_vnd:number;colors:{label:string;hex:string}[]}[];options:{option_type:string;option_value:string;method:string|null;option_surcharge_vnd:number}[];
  areas:{size_label:string;side:string;width_mm:number;height_mm:number}[];shapes:Shape[];image_asset_ids:string[]};
type Result={status:string;product:Product;photos:Photo[]};
const TABS={basics:"Basics",pricing:"Pricing",options:"Sizes, colours, fabrics",print:"Printing",images:"Images"} as const;
type Tab=keyof typeof TABS;
const AUDIENCE:Record<string,string>={unisex:"Unisex",male:"Men",female:"Women"};
const OPTION_TYPE:Record<string,string>={PrintMethod:"Print method",PrintSide:"Print side",Material:"Material"};
// "Back" alone is translated as the navigation word, so sides use their full name.
const sideName=(side:string)=>`${side} side`;
const vnd=new Intl.NumberFormat("vi-VN"),image=(id:string)=>`/api/consultant/products/images/${id}`;
const Card=({title,children}:{title:string;children:ReactNode})=><section className="pe-card"><h2 className="pe-card-title">{title}</h2>{children}</section>;
const Facts=({rows}:{rows:[string,ReactNode][]})=><dl className="pe-facts">{rows.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value||"—"}</dd></div>)}</dl>;

// The Sales view of a Published product: the same sections as the Sales Admin page, without inputs, cost or production settings.
export function ProductView({id}:{id:string}) {
  const [data,setData]=useState<Result>(),[error,setError]=useState(""),[retry,setRetry]=useState(0),[tab,setTab]=useState<Tab>("basics"),[back,setBack]=useState("/consultant/products");
  useEffect(()=>{
    const t=window.location.hash.slice(1);if(t in TABS)setTab(t as Tab);
    const origin=new URLSearchParams(window.location.search).get("from");
    if(origin){try{const url=new URL(origin,window.location.origin);if(url.origin===window.location.origin&&url.pathname==="/consultant/products")setBack(url.pathname+url.search);}catch{}}
  },[]);
  useEffect(()=>{
    const c=new AbortController();setError("");
    fetch(`/api/consultant/products/${id}`,{signal:c.signal,cache:"no-store"}).then(async r=>{const b=await r.json();if(!r.ok)throw new Error(b.error?.message??"Products unavailable.");setData(b);}).catch(e=>{if(e.name!=="AbortError")setError(e.message);});
    return()=>c.abort();
  },[id,retry]);
  if(!data)return <section><p role={error?"alert":"status"}>{error||"Loading product…"}</p>{error&&<button type="button" onClick={()=>setRetry(retry+1)}>Retry</button>}<p><a href={back}>Back to products</a></p></section>;
  const {product:p,photos,status}=data;
  const tiers=[...p.tiers].filter(t=>t.quantity_to===null||t.quantity_to>=p.min_order_quantity);
  const summary=priceSummary(p.tiers.map(t=>({from:t.quantity_from,to:t.quantity_to,unit_price_vnd:t.unit_price_vnd})),p.materials.map(m=>m.option_surcharge_vnd),p.min_order_quantity);
  const cover=photos[0]?.asset_id??p.image_asset_ids[0];
  const calibrated=photos.filter((x):x is Photo&{frame:NonNullable<Photo["frame"]>}=>!!x.frame);
  const open=(t:Tab)=>{setTab(t);window.history.replaceState(null,"",`#${t}`);};
  return <section className="product-editor products-v2 pe pe-rules">
    <div className="editor-heading pe-head"><div><p className="admin-eyebrow">Catalog / <a href={back}>Products</a></p><h1>{p.name}<span className={`admin-badge status-${status.toLowerCase()}`}><i aria-hidden="true"/>{status}</span></h1><p>{p.sku}</p></div><a className="pe-secondary-link" href={back}>Back to products</a></div>
    <div className="pe-tabs" role="tablist" aria-label="Product sections">{(Object.keys(TABS) as Tab[]).map(t=><button key={t} type="button" role="tab" id={`tab-${t}`} aria-controls="product-panel" aria-selected={tab===t} onClick={()=>open(t)}>{TABS[t]}</button>)}</div>
    <div className="editor-body"><div role="tabpanel" id="product-panel" aria-labelledby={`tab-${tab}`}>
      {tab==="basics"&&<Card title="Basic information"><Facts rows={[["Category",p.category],["Sub-category",p.subcategory],["Branch",p.branch],["Garment subtype",p.sub_type],["Audience",p.audience?AUDIENCE[p.audience]??p.audience:null],["Collar style",p.collar_style],["Sleeve style",p.sleeve_style],["Industries",p.industries.join(", ")],["Description",p.description],["Curated keywords",p.keywords]]}/></Card>}
      {tab==="pricing"&&<><Card title="Order quantity"><Facts rows={[["MOQ (total garments)",vnd.format(p.min_order_quantity)],["Per-order capacity (garments)",vnd.format(p.max_units_per_order)]]}/></Card>
        <Card title="Customer price per garment (VND)"><p className="pe-hint">Quantity tier price + fabric surcharge, excluding printing. Catalog and product page show the From price.</p>
          {tiers.length>0&&p.materials.length>0?<div className="admin-table-wrap"><table className="admin-table pe-price-table"><thead><tr><th scope="col">Fabric</th>{tiers.map(t=><th scope="col" className="num" key={t.quantity_from}>{Math.max(t.quantity_from,p.min_order_quantity)}{t.quantity_to===null?"+":`–${t.quantity_to}`}</th>)}</tr></thead><tbody>{p.materials.map(m=><tr key={m.id}><th scope="row">{m.label}</th>{tiers.map(t=><td className="num" key={t.quantity_from}>{vnd.format(t.unit_price_vnd+m.option_surcharge_vnd)}<small>{vnd.format(t.unit_price_vnd)} + {vnd.format(m.option_surcharge_vnd)}</small></td>)}</tr>)}</tbody></table></div>:<p>—</p>}</Card></>}
      {tab==="options"&&<><Card title="Sizes"><div className="pe-chips">{p.sizes.map(s=><span className="pe-tag" key={s}>{s}</span>)}</div></Card>
        <Card title="Colours per fabric">{p.materials.map(m=><div className="pe-group" key={m.id}><h3>{m.label}</h3><div className="pe-chips">{m.colors.length?m.colors.map(c=><span className="pe-tag" key={c.label}><i className="pe-dot" style={{background:c.hex}}/>{c.label}</span>):p.colors.map(c=><span className="pe-tag" key={c}>{c}</span>)}</div></div>)}</Card></>}
      {tab==="print"&&<><Card title="Print methods, sides and surcharges"><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th scope="col">Type</th><th scope="col">Option label</th><th scope="col">Method</th><th scope="col" className="num">Surcharge (VND)</th></tr></thead><tbody>{p.options.map((o,i)=><tr key={i}><td>{OPTION_TYPE[o.option_type]??o.option_type}</td><td>{o.option_type==="PrintSide"?sideName(o.option_value):o.option_value}</td><td>{o.method??"—"}</td><td className="num">{vnd.format(o.option_surcharge_vnd)}</td></tr>)}</tbody></table></div></Card>
        <Card title="Garment surface by size (mm)"><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th scope="col">Size</th><th scope="col">Side</th><th scope="col" className="num">Width × height (mm)</th></tr></thead><tbody>{[...p.areas].sort((a,b)=>p.sizes.indexOf(a.size_label)-p.sizes.indexOf(b.size_label)||b.side.localeCompare(a.side)).map(a=><tr key={a.size_label+a.side}><td>{a.size_label}</td><td>{sideName(a.side)}</td><td className="num">{a.width_mm} × {a.height_mm}</td></tr>)}</tbody></table></div></Card>
        <Card title="No-print zones">{(["Front","Back"] as Side[]).map(side=>{const own=p.areas.filter(a=>a.side===side);if(!own.length)return null;
          const area={w:Math.max(...own.map(a=>a.width_mm)),h:Math.max(...own.map(a=>a.height_mm))},drawn=p.shapes.filter(s=>s.side===side&&s.mode==="block");
          // Without drawn zones the garment style's standard exclusions apply, so show those.
          return <PrintShapes key={side} readOnly side={side} area={area} photos={calibrated.filter(x=>x.side===side)} shapes={drawn.length?drawn:proposal(p.subcategory_code,side,area.w,area.h)} suggest={()=>[]} onChange={()=>{}}/>;})}</Card></>}
      {tab==="images"&&<Card title="Images"><div className="pe-tiles">{photos.length?photos.map(x=><figure className="pe-tile" key={x.asset_id+x.side}><img className="editor-image" src={image(x.asset_id)} alt="" loading="lazy"/><span>{x.material} · {x.color} · {sideName(x.side)}</span></figure>):p.image_asset_ids.map(x=><figure className="pe-tile" key={x}><img className="editor-image" src={image(x)} alt={p.name} loading="lazy"/></figure>)}</div>{!cover&&<p>No cover image</p>}</Card>}
    </div><div className="pe-side" role="region" aria-label="Catalog preview" tabIndex={0}><aside className="editor-preview pe-preview"><p className="pe-kicker">Catalog preview</p><div className="pe-cover">{cover?<img src={image(cover)} alt={p.name}/>:<span>No cover image</span>}</div><h2>{p.name}</h2><p>{p.sku} · {p.category}</p>{summary&&<p className="pe-price-from"><strong>From {vnd.format(summary.from)} ₫</strong></p>}</aside>
      <aside className="pe-checklist pe-summary"><h2>Summary</h2><dl><dt>MOQ / capacity</dt><dd>{vnd.format(p.min_order_quantity)} / {vnd.format(p.max_units_per_order)}</dd><dt>Sizes</dt><dd>{p.sizes.join(", ")||"None"}</dd><dt>Colours</dt><dd>{p.colors.length?p.colors.map((c,i)=><span key={c}>{i>0&&", "}<span>{c}</span></span>):"None"}</dd><dt>Materials</dt><dd>{p.materials.map(m=>m.label).join(", ")||"None"}</dd></dl></aside></div></div>
  </section>;
}
