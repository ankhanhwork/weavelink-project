"use client";
import {useEffect,useRef,useState} from "react";

// Native date inputs follow the browser language, so the text is kept as dd/mm/yyyy and the value as ISO.
const show=(iso:string)=>iso.split("-").reverse().join("/");
function parse(text:string){
 const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);if(!m)return "";
 const iso=`${m[3]}-${m[2]}-${m[1]}`,d=new Date(`${iso}T00:00:00Z`);
 return !Number.isNaN(d.getTime())&&d.toISOString().startsWith(iso)?iso:"";
}

export function DateField({id,value,min,invalid,onChange,onBlur}:{id:string;value:string;min?:string;invalid?:boolean;onChange:(iso:string)=>void;onBlur?:()=>void}){
 const[text,setText]=useState(show(value)),picker=useRef<HTMLInputElement>(null);
 useEffect(()=>{if(value)setText(show(value));},[value]);
 const type=(raw:string)=>{const n=raw.replace(/\D/g,"").slice(0,8),next=[n.slice(0,2),n.slice(2,4),n.slice(4)].filter(Boolean).join("/");setText(next);onChange(parse(next));};
 return <span className={`bp-datefield${invalid?" is-invalid":""}`}>
  <input id={id} type="text" inputMode="numeric" autoComplete="off" placeholder="dd/mm/yyyy" value={text} aria-invalid={invalid||undefined} onChange={e=>type(e.target.value)} onBlur={onBlur}/>
  <button type="button" aria-label="Open calendar" onClick={()=>picker.current?.showPicker()}><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M2 3.5h12v10.5H2zM2 6.5h12M5 1.5v3M11 1.5v3"/></svg></button>
  <input ref={picker} type="date" className="bp-picker" tabIndex={-1} aria-hidden="true" min={min} value={value} onChange={e=>{setText(show(e.target.value));onChange(e.target.value);}}/>
 </span>;
}
