"use client";
import {useState} from "react";
import {findUnit,searchUnits} from "../../../../../../packages/domain/address/units";

// A list the customer can type into without accents; only a listed name is ever picked.
export function UnitCombobox({name,label,options,value,onPick,onBlur,placeholder,disabled,error}:{name:string;label:string;options:string[];value:string;onPick:(v:string)=>void;onBlur:()=>void;placeholder:string;disabled?:boolean;error?:string}){
  const [text,setText]=useState<string|null>(null),[open,setOpen]=useState(false),[active,setActive]=useState(-1);
  const list=searchUnits(options,text??""),listId=`${name}-list`;
  const pick=(v:string)=>{onPick(v);setText(null);setOpen(false);setActive(-1);};
  const move=(i:number)=>{setOpen(true);setActive(i);document.getElementById(`${name}-${i}`)?.scrollIntoView({block:"nearest"});};
  return <div className="order-field unit-combobox"><label htmlFor={name}>{label}</label>
    <input id={name} name={name} role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={listId} aria-activedescendant={open&&active>=0?`${name}-${active}`:undefined} aria-required="true" aria-invalid={!!error} aria-describedby={error?`err_${name}`:undefined} autoComplete="off" disabled={disabled} placeholder={placeholder} value={text??value}
      onFocus={e=>{e.target.select();setOpen(true);}} onClick={()=>setOpen(true)} onChange={e=>{setText(e.target.value);setOpen(true);setActive(-1);}}
      onBlur={()=>{if(text!==null){const match=findUnit(options,text);onPick(match??"");if(match||!text.trim())setText(null);}setOpen(false);setActive(-1);onBlur();}}
      onKeyDown={e=>{if(e.key==="ArrowDown"){e.preventDefault();move(Math.min(active+1,list.length-1));}else if(e.key==="ArrowUp"){e.preventDefault();move(Math.max(active-1,0));}else if(e.key==="Enter"&&open){e.preventDefault();const v=list[active]??(text?list[0]:undefined);if(v)pick(v);}else if(e.key==="Escape")setOpen(false);}}/>
    {open&&!disabled&&<ul id={listId} role="listbox" aria-label={label}>{list.map((o,i)=><li key={o} id={`${name}-${i}`} role="option" aria-selected={o===value} className={i===active?"is-active":undefined} onMouseDown={e=>{e.preventDefault();pick(o);}}>{o}</li>)}{!list.length&&<li className="is-empty" role="presentation">No match in the list</li>}</ul>}
    {error&&<small id={`err_${name}`} className="field-error">{text?"Choose one from the list.":error}</small>}</div>;
}
