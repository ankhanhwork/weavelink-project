'use client';
import {useState} from 'react';
import styles from './overview.module.css';
type Answer={question:string;answer_status:string;findings:{kind?:string;text:string;evidence:{label:string;value:string}[]}[];caveats:string[];clarification:string|null;source:{result_id:string;observed_until:string|null}};
const statusText:Record<string,string>={insufficient_data:'This report does not contain enough data to answer.',unsupported:'This needs other filters or data. Change the report filters, refresh, then ask again.',clarification:'Please clarify the question.'};

// MFG-11 §5.7: conversation lives only in this page's memory; reload, navigation or logout clears it.
export function ExplainPanel({resultId}:{resultId:string}){
 const [question,setQuestion]=useState(''),[answers,setAnswers]=useState<Answer[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function ask(){
  setBusy(true);setError('');
  try{
   const response=await fetch('/api/admin/analytics/explain',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({result_id:resultId,question})});
   const body=await response.json();
   if(!response.ok){setError(body.error?.message??'AI explanation is unavailable. The report remains available.');if(response.status===401||response.status===403)setAnswers([]);return;}
   setAnswers(a=>[{...body,question},...a].slice(0,5));setQuestion('');
  }catch{setError('AI explanation is unavailable. The report remains available.');}
  finally{setBusy(false);}
 }
 return <section className={styles.panel} aria-label="AI explanation">
  <h2>Ask AI about this report</h2>
  <p>The AI reads only this saved report&apos;s aggregate figures. Every number shown comes from the report, not from the AI. Questions and answers are not stored. Answers follow the language of your question.</p>
  <form className={styles.ask} onSubmit={e=>{e.preventDefault();if(question.trim().length>=3)void ask();}}>
   <label>Question<textarea value={question} maxLength={500} rows={3} disabled={busy} onChange={e=>setQuestion(e.target.value)} placeholder="e.g. Why is net cash different from revenue?"/></label>
   <button type="submit" disabled={busy||question.trim().length<3}>{busy?'Asking…':'Ask'}</button>
  </form>
  {error&&<p role="alert">{error}</p>}
  {answers.map((a,i)=><article key={i} className={styles.answer} aria-live={i===0?'polite':undefined}>
   <h3>{a.question}</h3>
   {a.source.result_id!==resultId&&<p><strong>From a previous report</strong>, not the one shown now.</p>}
   {statusText[a.answer_status]&&<p>{statusText[a.answer_status]}</p>}
   {a.clarification&&<p>{a.clarification}</p>}
   <ul>{a.findings.map((f,j)=><li key={j}>{f.text}<small> — Source: {f.evidence.map(e=>`${e.label}: ${e.value}`).join('; ')}</small></li>)}</ul>
   {a.caveats.length>0&&<details><summary>Caveats</summary><ul>{a.caveats.map((c,j)=><li key={j}>{c}</li>)}</ul></details>}
   <p><small>Source report observed through {a.source.observed_until?new Date(a.source.observed_until).toLocaleString('en-GB',{timeZone:'Asia/Ho_Chi_Minh'}):'—'}.</small></p>
  </article>)}
 </section>;
}
