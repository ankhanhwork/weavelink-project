"use client";
import {useEffect,useState} from "react";
import type {CSSProperties,ReactNode} from "react";
import {colourLabel} from "./detail-labels";
import {announceVariant,SELECT_EVENT,type Variant} from "./variant-view";
import {gradientNote,printMethodLabel,printProblem,type PrintRule} from "../../../../../../packages/domain/catalog/print-rules";

type Colour={name:string;hex:string;is_light:boolean};
type Material={label:string;display_label:string;surcharge_vnd:number;grade:string|null;cotton_pct:number|null;polyester_pct:number|null;gsm:number|null;colors:Colour[]};
type Tier={from:number;to:number|null;unit_price_vnd:number};
const price=(n:number)=>`${new Intl.NumberFormat("vi-VN").format(n)} ₫`;
const grade:Record<string,string>={basic:"Standard grade",standard:"Mid grade",premium:"Premium grade"};

// MFG-04 5.6.2–5.6.4 / S15: material first, then its colours; the price table and print methods follow the material.
export function MaterialPricing({materials,tiers,moq,maxUnits,rules,fallbackColors,initialColour,children,lang}:{lang:"vi"|"en";initialColour:string;children:ReactNode;materials:Material[];tiers:Tier[];moq:number;maxUnits:number;rules:PrintRule[];fallbackColors:string[]}){
  const vi=lang==="vi";
  const [pick,setPick]=useState(0),[colour,setColour]=useState<string|undefined>(initialColour||undefined),[typed,setTyped]=useState(String(moq)),[notice,setNotice]=useState("");
  const m=materials[pick];
  // Each fabric is priced against the cheapest one, whose price is already in the "From" price.
  const cheapest=materials.length?materials.reduce((a,b)=>b.surcharge_vnd<a.surcharge_vnd?b:a):undefined;
  const colours=m?.colors.length?m.colors:fallbackColors.map(name=>({name,hex:"",is_light:false}));
  const choose=(i:number)=>{setPick(i);const next=materials[i];if(colour&&next.colors.length&&!next.colors.some(c=>c.name===colour)){setNotice(vi?`Vải ${next.display_label} không có màu ${colourLabel(colour,lang)}. Hãy chọn màu khác.`:`${colour} is not offered on ${next.display_label}; choose another colour.`);setColour(undefined);}else setNotice("");};
  const shown=tiers.filter(t=>t.to===null||t.to>=moq).map(t=>({...t,from:Math.max(t.from,moq)}));
  const unit=(t:Tier)=>t.unit_price_vnd+(m?.surcharge_vnd??0),quantity=Number(typed),valid=Number.isInteger(quantity)&&quantity>=moq&&quantity<=maxUnits,tier=valid?shown.findLastIndex(t=>t.from<=quantity):-1,now=shown[tier],next=shown.slice(tier+1).find(t=>now&&t.unit_price_vnd<now.unit_price_vnd&&t.from<=maxUnits);
  const checked=rules.map(rule=>({rule,problem:printProblem(rule,m?{label:m.label,cotton_pct:m.cotton_pct,polyester_pct:m.polyester_pct}:undefined,colours.find(c=>c.name===colour)?.is_light??true,undefined,undefined,{lang,fabricLabel:m?.display_label})}));
  const usable=checked.filter(c=>!c.problem),blocked=checked.filter(c=>c.problem);
  const limits=(r:PrintRule)=>`${r.max_colors?`up to ${r.max_colors} colours`:"unlimited colours"}${r.gradient_support?" · gradients":""}${r.light_only?" · light colours only":""}`;
  const localizedLimits=(r:PrintRule)=>vi?[r.max_colors?`Tối đa ${r.max_colors} màu`:"Không giới hạn màu",r.gradient_support&&"Hỗ trợ chuyển sắc",r.light_only&&"Chỉ dùng trên màu sáng"].filter(Boolean).join(" · "):limits(r);
  const quantityRange=vi?`Tối thiểu ${moq} · Tối đa ${maxUnits}`:`Minimum ${moq} · Maximum ${maxUnits}`;
  const selected=colours.find(c=>c.name===colour);
  // The first colour is preselected so the gallery and sticky bar always show a concrete variant.
  useEffect(()=>{if(!colour&&colours[0])setColour(colours[0].name);},[colour,colours]);
  // A gallery photo click picks its material and colour here.
  useEffect(()=>{const on=(e:Event)=>{const d=(e as CustomEvent<Variant>).detail,i=materials.findIndex(x=>x.label===d.material);if(i>=0)setPick(i);setColour(d.color);setNotice("");};window.addEventListener(SELECT_EVENT,on);return()=>window.removeEventListener(SELECT_EVENT,on);},[materials]);
  // Next task: on first load the sticky bar further down the page has not started listening yet.
  useEffect(()=>{if(!m||!selected)return;const t=setTimeout(()=>announceVariant({material:m.label,color:selected.name,hex:selected.hex||undefined}));return()=>clearTimeout(t);},[m,selected]);
  return <section className="detail-material" aria-labelledby="material-title">
    <h2 id="material-title">{vi?'Chất liệu, màu sắc và giá':'Material, colour and price'}</h2>
    {materials.length>0&&<div className="detail-choice" role="radiogroup" aria-label={vi?'Chất liệu':'Material'}>{materials.map((x,i)=><button type="button" role="radio" aria-checked={i===pick} key={x.label} className={i===pick?"is-on":""} onClick={()=>choose(i)}>
      <strong>{x.display_label}</strong><small>{[x.grade&&(vi?({basic:"Hạng tiêu chuẩn",standard:"Hạng trung",premium:"Hạng cao cấp"} as Record<string,string>)[x.grade]:grade[x.grade]),x.cotton_pct!==null&&x.polyester_pct!==null?`${x.cotton_pct}% cotton · ${x.polyester_pct}% ${vi?"polyester":"poly"}`:null,x.gsm?`${x.gsm} gsm`:null].filter(Boolean).join(" · ")}</small>
      <span>{cheapest&&x.surcharge_vnd>cheapest.surcharge_vnd?<><span>+{price(x.surcharge_vnd-cheapest.surcharge_vnd)}</span> <span>{vi?'mỗi sản phẩm so với':'per garment vs'}</span> <span>{cheapest.display_label}</span></>:vi?"Giá thấp nhất":"Lowest price"}</span></button>)}</div>}
    <div className="detail-swatches" role="radiogroup" aria-label={vi?`Màu của ${m?.display_label??"sản phẩm này"}`:`Colours for ${m?.display_label??"this product"}`}>{colours.map(c=><button type="button" role="radio" aria-checked={c.name===colour} key={c.name} className={c.name===colour?"is-on":""} onClick={()=>{setColour(c.name);setNotice("");}} title={colourLabel(c.name,lang)}>
      <span className="detail-swatch" style={c.hex?{background:c.hex}:undefined} aria-hidden="true"/>{colourLabel(c.name,lang)}</button>)}</div>
    {notice&&<p className="detail-notice-inline" role="status">{notice}</p>}
    {shown.length>0&&<div className="pd-price">
      <div className="pd-price-now"><label htmlFor="pd-quantity">{vi?'Số lượng':'Quantity'}</label><input id="pd-quantity" type="number" inputMode="numeric" min={moq} max={maxUnits} value={typed} aria-describedby="pd-next" aria-invalid={!valid||undefined} onChange={e=>setTyped(e.target.value)} onBlur={()=>{if(!typed)setTyped(String(moq));}}/><p aria-live="polite"><strong>{now?price(unit(now)):"—"}</strong> <small>{vi?'mỗi sản phẩm':'per garment'}</small></p></div>
      <input type="range" aria-label={vi?'Số lượng':'Quantity'} min={moq} max={maxUnits} value={Math.min(maxUnits,Math.max(moq,quantity||moq))} onChange={e=>setTyped(e.target.value)}/>
      <div className="pd-steps">{shown.filter(t=>t.from<=maxUnits).map((t,i)=><button type="button" key={t.from} aria-pressed={i===tier} style={{"--step":i} as CSSProperties} onClick={()=>setTyped(String(t.from))}><b>{price(unit(t))}</b><small>{t.from}+</small></button>)}</div>
      <p className="pd-next" id="pd-next">{quantity>maxUnits?<><span>{vi?`Mỗi đơn đặt tối đa ${maxUnits} sản phẩm.`:`The maximum is ${maxUnits} pieces per order.`}</span> <a href="/contact">{vi?'Liên hệ Dony để nhận báo giá':'Contact Dony for a quote'}</a></>:!valid?quantityRange:next?(vi?`Thêm ${next.from-quantity} sản phẩm để còn ${price(unit(next))} mỗi sản phẩm`:`Add ${next.from-quantity} garments to pay ${price(unit(next))} each`):vi?"Đã đạt giá thấp nhất":"Lowest price reached"}</p>
    </div>}
    {children}
    <details className="pd-more"><summary>{vi?'Bảng giá đầy đủ':'Full price table'}</summary><div className="detail-table-wrap"><table className="detail-table"><caption className="visually-hidden">{lang==="vi"?"Giá mỗi sản phẩm":"Price per garment"}{m&& (lang==="vi"?` với vải ${m.display_label}`:` for ${m.display_label}`)}</caption><thead><tr><th scope="col">{vi?'Số lượng':'Quantity'}</th><th scope="col">{vi?'Giá mỗi sản phẩm':'Price per garment'}</th></tr></thead>
      <tbody>{shown.map(t=><tr key={t.from}><td>{t.to===null?`${t.from}+`:`${t.from}–${t.to}`}</td><td>{price(unit(t))}</td></tr>)}
      <tr><td>{maxUnits+1}+</td><td><a href="/contact">{vi?'Liên hệ Dony để nhận báo giá':'Contact Dony for a quote'}</a></td></tr></tbody></table></div></details>
    <p className="detail-hint">{vi?'Giá tham khảo theo bảng giá Dony 2025, chưa gồm in/thêu. Giá thay đổi theo chất liệu, kỹ thuật và số lượng. Dony xác nhận báo giá chính thức.':'Reference prices from the Dony 2025 price list, excluding printing. Prices vary by material, technique and quantity; Dony confirms the official quote.'}<br/>{quantityRange}</p>
    {rules.length>0&&<><h3>{vi?"Kỹ thuật in trên":"Print methods on"} {m?.display_label}</h3><ul className="pd-methods">{usable.map(({rule:r})=><li key={r.id}><strong>{printMethodLabel(r,lang)}</strong> <span>{localizedLimits(r)}</span>{gradientNote(r.code)&&<small>{vi?"Hiệu ứng chuyển sắc cần kỹ thuật đặc biệt và phải được xưởng xác nhận.":gradientNote(r.code)}</small>}</li>)}</ul>
      {blocked.length>0&&<details className="pd-more"><summary>{vi?'Không áp dụng cho chất liệu và màu này':'Not available for this fabric and colour'}</summary><ul className="detail-list">{blocked.map(({rule:r,problem})=><li key={r.id}><span>{printMethodLabel(r,lang)}</span><span className="detail-print-no">{problem}</span></li>)}</ul></details>}</>}
  </section>;
}
