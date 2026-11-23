'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import styles from './overview.module.css';
import {ExportPanel} from './export-panel';
import {ExplainPanel} from './explain-panel';
// Shared S47 header, tabs, Export menu and right-side AI panel for both tabs.
export function AnalyticsFrame({tab,resultId,datasets,chips,suggestions,stage,waitingState,meta,children}:{stage?:string;waitingState?:string;tab:'overview'|'journey';resultId:string|null;datasets:string[];chips:string[];suggestions:string[];meta?:ReactNode;children:ReactNode}){
 const [ai,setAi]=useState(false),opener=useRef<HTMLButtonElement>(null);
 const open=ai&&!!resultId,drawer=useRef<HTMLElement>(null);
 const close=()=>{setAi(false);opener.current?.focus();};
 // Move focus into the drawer when it slides in, so keyboard users land on its controls.
 useEffect(()=>{if(open)drawer.current?.querySelector<HTMLElement>('button,textarea')?.focus();},[open]);
 return <main className={`${styles.frame} ${open?styles.pushed:''}`}>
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
   <nav className={styles.tabs} aria-label="Analytics reports"><a href="/admin/analytics" aria-current={tab==='overview'?'page':undefined}>Overview</a><a href="/admin/analytics/journey" aria-current={tab==='journey'?'page':undefined}>Journey &amp; conversion</a></nav>
   {children}
  </div>
  {/* Unmounted with the result, so a lost session or expired result also clears the conversation. */}
  {/* Slide-out drawer: stays mounted while closed (inert) so the in-page conversation survives close/reopen. */}
  {/* Portal to <body>: an ancestor in the Staff shell otherwise becomes the fixed-position container. */}
  {resultId&&typeof document!=='undefined'&&createPortal(<aside ref={drawer} id="analytics-ai" className={`${styles.ai} ${open?styles.aiOpen:''}`} inert={!open} aria-hidden={!open} aria-label="Analyze with AI" onKeyDown={e=>{if(e.key==='Escape')close();}}>
   <ExplainPanel stage={stage} waitingState={waitingState} resultId={resultId} chips={chips} suggestions={suggestions} onClose={close}/>
  </aside>,document.body)}
 </main>;
}
