"use client";
import {useState,type ReactNode,type SyntheticEvent} from "react";
// Owner request 2026-12-19: helper text sits behind an (i) that opens on hover, focus or tap instead of filling the panels.
// The tip opens below when there is no room above it (the sticky top bar would cover it).
export function Info({children,label="More information",align="center"}:{children:ReactNode;label?:string;align?:"start"|"center"|"end"}){
  const [down,setDown]=useState(false);
  const place=(e:SyntheticEvent<HTMLElement>)=>{const bar=document.querySelector(".dt-topbar")?.getBoundingClientRect().bottom??0;setDown(e.currentTarget.getBoundingClientRect().top-Math.max(bar,0)<140);};
  return <span className={`dt-info is-${align}${down?" is-down":""}`} tabIndex={0} role="button" aria-label={label} onMouseEnter={place} onFocus={place}><span aria-hidden="true">i</span><span className="dt-info-tip" role="tooltip">{children}</span></span>;
}
