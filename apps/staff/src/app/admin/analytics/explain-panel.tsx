'use client';
import {useEffect,useRef,useState} from 'react';
import styles from './overview.module.css';
type Answer={answer_status:string;findings:{kind?:string;text:string;evidence:{label:string;value:string}[]}[];caveats:string[];clarification:string|null;applied?:string;proposal?:{plan:unknown;periods:string[];applied:string};queried?:{href:string;label:string;observed_until:string;expires_at:string}[];source:{result_id:string;observed_until:string|null;expires_at:string}};
// One question and its reply. `pending` shows the question at once while the reply is on its way.
type Turn={id:number;question:string;resultId:string;sourceHref:string;pending:boolean;plan?:unknown;answer?:Answer;error?:string};
const statusText:Record<string,string>={insufficient_data:'This report does not contain enough data to answer.',unsupported:'The assistant cannot answer this question.',clarification:'Please clarify the question.',proposal:'This needs figures outside the open report:'};
const time=(v:string|null)=>v?new Date(v).toLocaleString('en-GB',{timeZone:'Asia/Ho_Chi_Minh'}):'—';
const unavailable='AI explanation is unavailable. The report remains available.';

// MFG-11 §5.7: conversation lives only in this page's memory; reload, navigation or logout clears it.
export function ExplainPanel({resultId,stage,waitingState,chips,suggestions,queries,onClose}:{queries:boolean;stage?:string;waitingState?:string;resultId:string;chips:string[];suggestions:string[];onClose:()=>void}){
 const [question,setQuestion]=useState(''),[turns,setTurns]=useState<Turn[]>([]),[denied,setDenied]=useState('');
 const submitting=useRef(false),nextId=useRef(1),last=useRef<HTMLDivElement>(null);
 const latest=turns[turns.length-1],busy=turns.some(t=>t.pending);
 // Runs when a question is sent and again when its reply lands, so the newest exchange stays in view.
 useEffect(()=>{
  if(!latest)return;
  const calm=window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  last.current?.scrollIntoView({block:'start',behavior:calm?'auto':'smooth'});
 },[latest?.id,latest?.pending]);// eslint-disable-line react-hooks/exhaustive-deps
 async function send(text:string,retry?:Turn,plan?:unknown){
  if(submitting.current)return;
  submitting.current=true;setDenied('');
  const source=new URL(window.location.href);
  source.searchParams.set('result_id',resultId);
  if(stage)source.searchParams.set('stage',stage);
  if(waitingState)source.searchParams.set('waiting',waitingState);
  // A proposal belongs to the report it was made for, even when the page has moved on.
  const turn:Turn=retry?{...retry,plan,pending:true,error:undefined}:{id:nextId.current++,question:text,resultId,sourceHref:source.pathname+source.search,pending:true};
  const history=turns.filter(t=>t.id!==turn.id&&t.resultId===turn.resultId&&t.answer).slice(-3).map(t=>t.question);
  const settle=(change:Partial<Turn>)=>setTurns(list=>list.map(t=>t.id===turn.id?{...t,...change,pending:false}:t));
  setTurns(list=>retry?list.map(t=>t.id===turn.id?turn:t):[...list,turn].slice(-5));
  try{
   const response=await fetch('/api/admin/analytics/explain',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({result_id:turn.resultId,question:text,...(plan?{plan}:{stage,waiting_state:waitingState||undefined,...(history.length?{history}:{})})})});
   const body=await response.json();
   if(response.status===401||response.status===403){setTurns([]);setDenied(body.error?.message??unavailable);}
   else if(!response.ok)settle({error:body.error?.message??unavailable});
   else settle({answer:body,plan:undefined});
  }catch{settle({error:unavailable});}
  finally{submitting.current=false;}
 }
 const submit=()=>{const text=question.trim();if(text.length<3||busy)return;setQuestion('');void send(text);};
 return <>
  <div className={styles.aiHead}><h2>Analyze with AI</h2><button type="button" className={styles.close} aria-label="Close AI panel" onClick={onClose}>×</button></div>
  <div className={styles.chips}>{chips.map(c=><span key={c}>{c}</span>)}</div>
  <p className={styles.info}>ⓘ Chat clears when you reload or leave this page. The AI never sees customer records; every number comes from a saved report.</p>
  <div className={styles.turns} aria-live="polite">{turns.map(t=>{const a=t.answer;return <div key={t.id} ref={t===latest?last:undefined} className={styles.turn}>
   <p className={styles.question} data-no-translate>{t.question}</p>
   {t.pending?<p className={styles.typing} role="status"><span className="visually-hidden">Analyzing…</span><i/><i/><i/></p>
   :t.error?<div className={`${styles.answer} ${styles.reply}`}><p role="alert" className={styles.error}>{t.error}</p><button type="button" className={styles.action} disabled={busy} onClick={()=>void send(t.question,t,t.plan)}>Retry</button></div>
   :a&&<article className={`${styles.answer} ${styles.reply}`}>
    {!a.queried&&a.source.result_id!==resultId&&<p><strong>From a previous report</strong>, not the one shown now.</p>}
    {statusText[a.answer_status]&&<p>{statusText[a.answer_status]}</p>}
    {a.clarification&&<p>{a.clarification}</p>}
    {a.proposal&&<><ul className={styles.proposal}>{a.proposal.periods.map(p=><li key={p}><strong>{p}</strong></li>)}<li>{a.proposal.applied}</li></ul><button type="button" className={styles.action} disabled={busy} onClick={()=>void send(t.question,t,a.proposal!.plan)}>Show these figures</button></>}
    {/* Planned answers are already worded in the question's language. */}
    {a.findings.map((f,j)=><div key={j} data-no-translate={a.queried?'':undefined} style={{display:'grid',gap:6}}>
     <p>{f.text}</p>
     {f.evidence.length>0&&<table className={styles.evidence}><tbody>{f.evidence.map((e,k)=><tr key={k}><td>{e.label}</td><td>{e.value}</td></tr>)}</tbody></table>}
    </div>)}
    {a.applied&&<p className={styles.muted}>{a.applied}</p>}
    {a.caveats.length>0&&<details className={styles.details} open={!!a.queried||!a.findings.length}><summary>Caveats</summary><ul>{a.caveats.map((c,j)=><li key={j}>{c}</li>)}</ul></details>}
    {a.queried?a.queried.map(q=><div key={q.href} className={styles.source}><strong>Source:</strong> <a href={q.href}>{q.label}</a> · Observed through {time(q.observed_until)} · Expires {time(q.expires_at)}</div>):!a.proposal&&<div className={styles.source}><strong>Source:</strong> <a href={t.sourceHref}>Saved report {a.source.result_id.slice(0,8)}</a> · Observed through {time(a.source.observed_until)}{a.source.expires_at&&<> · Expires {time(a.source.expires_at)}</>}</div>}
   </article>}
  </div>;})}</div>
  {denied&&<p role="alert" className={styles.error}>{denied}</p>}
  <div className={styles.composer}>
   <div className={`${styles.suggest} ${turns.length?styles.compact:''}`} role="group" aria-label="Suggested questions">{suggestions.map(s=><button key={s} type="button" disabled={busy} onClick={e=>void send(e.currentTarget.textContent??s)}>{s}</button>)}</div>
   <form className={styles.ask} onSubmit={e=>{e.preventDefault();submit();}}>
    <label className="visually-hidden" htmlFor="analytics-question">Question</label>
    {/* Stays enabled while waiting so focus and the next draft survive; isComposing protects Vietnamese input methods. */}
    <textarea id="analytics-question" value={question} maxLength={500} rows={1} onChange={e=>setQuestion(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();submit();}}} placeholder="Ask about these metrics…"/>
    <button type="submit" aria-label="Send question" disabled={busy||question.trim().length<3}>➤</button>
   </form>
   <p className={styles.muted}>{queries?'ⓘ You can name another period or product and ask follow-up questions. The report on screen does not change.':'ⓘ Answers use the period of the saved report.'}</p>
  </div>
 </>;
}
