'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {useGlidingInk} from '../../ink-tabs';
import {createPortal} from 'react-dom';
import Link from 'next/link';
import {useContext} from 'react';
import {AnalyticsFilters,type TabFilters} from './tab-filters';
import styles from './overview.module.css';
import {ExportPanel} from './export-panel';
import {ExplainPanel} from './explain-panel';
// Shared S47 header, tabs, Export menu and right-side AI panel for both tabs.
export function AnalyticsFrame({tab,tabFilters,resultId,datasets,chips,suggestions,queries=false,stage,waitingState,meta,children}:{queries?:boolean;tabFilters:TabFilters;stage?:string;waitingState?:string;tab:'overview'|'journey';resultId:string|null;datasets:string[];chips:string[];suggestions:string[];meta?:ReactNode;children:ReactNode}){
 const [ai,setAi]=useState(false),opener=useRef<HTMLButtonElement>(null);
 const tabsRef=useRef<HTMLElement>(null);useGlidingInk(tabsRef,[tab],'analytics-tabs');
 const frame=useRef<HTMLElement>(null);
 useEffect(()=>{
  const dismissRange=(event:PointerEvent)=>{
   const picker=frame.current?.querySelector<HTMLDetailsElement>(`details.${styles.rangePick}[open]`);
   if(picker&&!event.composedPath().includes(picker))picker.open=false;
  };
  document.addEventListener('pointerdown',dismissRange,true);
  return ()=>document.removeEventListener('pointerdown',dismissRange,true);
 },[]);
 const open=ai&&!!resultId,drawer=useRef<HTMLDialogElement>(null);
 const close=()=>{setAi(false);opener.current?.focus();};
 // Only the full-screen phone drawer is modal. Desktop keeps the report interactive.
 useEffect(()=>{
  const panel=drawer.current;
  if(!panel||!open)return;
  const narrow=window.matchMedia('(max-width:900px)');
  const show=()=>{
   if(panel.open)panel.close();
   if(narrow.matches)panel.showModal();else panel.show();
   panel.querySelector<HTMLElement>('button')?.focus();
  };
  show();narrow.addEventListener('change',show);
  return ()=>{narrow.removeEventListener('change',show);panel.close();};
 },[open]);
 const memory=useContext(AnalyticsFilters),other=tab==='overview'?'journey':'overview';
 const target=memory.current[other];
 const href=(target?.path??(other==='journey'?'/admin/analytics/journey':'/admin/analytics'))+(target?.query?'?'+new URLSearchParams(target.query):'');
 const remember=()=>{if(resultId)memory.current[tab]=tabFilters;};
 return <main ref={frame} className={`${styles.frame} ${open?styles.pushed:''}`}>
  <div className={styles.page}>
   <header className={styles.head}>
    <div><h1>Dony Analytics</h1><p>Insights on orders, revenue and customer growth across all Dony operations.</p></div>
    <div className={styles.headActions}>
     {meta}
     <span className={styles.chip}>Asia/Ho_Chi_Minh (GMT+7)</span>
     <button ref={opener} type="button" className={styles.aiButton} aria-expanded={open} aria-controls="analytics-ai" disabled={!resultId} onClick={()=>setAi(v=>!v)}>✦ Analyze with AI</button>
     <details className={styles.menu}><summary className={styles.exportButton} aria-disabled={!resultId}>⤓ Export ▾</summary>
      <div className={styles.menuBody}>{resultId?<ExportPanel key={resultId} resultId={resultId} datasets={datasets}/>:<p>Load a report before exporting.</p>}</div>
     </details>
    </div>
   </header>
   <nav ref={tabsRef} className={styles.tabs} aria-label="Analytics reports">{(['overview','journey'] as const).map(key=>{
    const label=key==='overview'?'Overview':'Journey & conversion';
    return key===tab?<a key={key} aria-current="page">{label}</a>:<Link key={key} prefetch={false} href={href} onNavigate={remember}>{label}</Link>;
   })}</nav>
   {children}
  </div>
  {/* Unmounted with the result, so a lost session or expired result also hides the conversation. */}
  {/* Slide-out drawer: stays mounted while closed (inert) so an unsent draft or open proposal survives close/reopen. */}
  {/* Portal to <body>: an ancestor in the Staff shell otherwise becomes the fixed-position container. */}
  {resultId&&typeof document!=='undefined'&&createPortal(<dialog ref={drawer} id="analytics-ai" className={`${styles.ai} ${open?styles.aiOpen:''}`} inert={!open} aria-hidden={!open} aria-label="Analyze with AI" onCancel={e=>{e.preventDefault();close();}} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();close();}}}>
   <ExplainPanel open={open} stage={stage} waitingState={waitingState} resultId={resultId} chips={chips} suggestions={suggestions} queries={queries} onClose={close}/>
  </dialog>,document.body)}
 </main>;
}
