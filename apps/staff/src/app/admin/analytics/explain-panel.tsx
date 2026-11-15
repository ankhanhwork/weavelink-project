'use client';
import {useState} from 'react';
import styles from './overview.module.css';
type Answer={question:string;answer_status:string;findings:{kind?:string;text:string;evidence:{label:string;value:string}[]}[];caveats:string[];clarification:string|null;source:{result_id:string;observed_until:string|null}};
const statusText:Record<string,string>={insufficient_data:'This report does not contain enough data to answer.',unsupported:'This question is outside what this report can answer. The assistant only explains the figures in this report.',clarification:'Please clarify the question.'};
const time=(v:string|null)=>v?new Date(v).toLocaleString('en-GB',{timeZone:'Asia/Ho_Chi_Minh'}):'—';

// MFG-11 §5.7: conversation lives only in this page's memory; reload, navigation or logout clears it.
export function ExplainPanel({resultId,chips,suggestions,onClose}:{resultId:string;chips:string[];suggestions:string[];onClose:()=>void}){
 const [question,setQuestion]=useState(''),[answers,setAnswers]=useState<Answer[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function ask(text:string){
  setBusy(true);setError('');
  try{
   const response=await fetch('/api/admin/analytics/explain',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({result_id:resultId,question:text})});
   const body=await response.json();
   if(!response.ok){setError(body.error?.message??'AI explanation is unavailable. The report remains available.');if(response.status===401||response.status===403)setAnswers([]);return;}
   setAnswers(a=>[...a,{...body,question:text}].slice(-5));setQuestion('');
  }catch{setError('AI explanation is unavailable. The report remains available.');}
  finally{setBusy(false);}
 }
 return <>
  <div className={styles.aiHead}><h2>Analyze with AI</h2><button type="button" className={styles.close} aria-label="Close AI panel" onClick={onClose}>×</button></div>
  <div className={styles.chips}>{chips.map(c=><span key={c}>{c}</span>)}</div>
  <p className={styles.info}>ⓘ Chat clears when you reload or leave this page. The AI reads only this saved report&apos;s aggregate figures; every number comes from the report.</p>
  {answers.map((a,i)=><div key={i} style={{display:'grid',gap:8}}>
   <p className={styles.question}>{a.question}</p>
   <article className={styles.answer} aria-live={i===answers.length-1?'polite':undefined}>
    {a.source.result_id!==resultId&&<p><strong>From a previous report</strong>, not the one shown now.</p>}
    {statusText[a.answer_status]&&<p>{statusText[a.answer_status]}</p>}
    {a.clarification&&<p>{a.clarification}</p>}
    {a.findings.map((f,j)=><div key={j} style={{display:'grid',gap:6}}>
     <p>{f.text}</p>
     {f.evidence.length>0&&<table className={styles.evidence}><tbody>{f.evidence.map(e=><tr key={e.label}><td>{e.label}</td><td>{e.value}</td></tr>)}</tbody></table>}
    </div>)}
    {a.caveats.length>0&&<details className={styles.details}><summary>Caveats</summary><ul>{a.caveats.map((c,j)=><li key={j}>{c}</li>)}</ul></details>}
    <div className={styles.source}><strong>Source:</strong> saved report {a.source.result_id.slice(0,8)} · Observed through {time(a.source.observed_until)}</div>
   </article>
  </div>)}
  {error&&<p role="alert" className={styles.error}>{error}</p>}
  <div><p className={styles.muted}>Suggested questions</p><div className={styles.suggest}>{suggestions.map(s=><button key={s} type="button" disabled={busy} onClick={()=>void ask(s)}>{s}</button>)}</div></div>
  <p className={styles.muted}>ⓘ Changing the analysis period requires Apply.</p>
  <form className={styles.ask} onSubmit={e=>{e.preventDefault();if(question.trim().length>=3)void ask(question);}}>
   <label className="visually-hidden" htmlFor="analytics-question">Question</label>
   <textarea id="analytics-question" value={question} maxLength={500} rows={1} disabled={busy} onChange={e=>setQuestion(e.target.value)} placeholder="Ask about these metrics…"/>
   <button type="submit" aria-label="Send question" disabled={busy||question.trim().length<3}>{busy?'…':'➤'}</button>
  </form>
 </>;
}
