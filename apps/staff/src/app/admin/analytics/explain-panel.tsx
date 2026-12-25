'use client';
import {Icon} from "@weavelink/auth/icon";
import {useContext,useEffect,useRef,useState} from 'react';
import {AnalyticsFilters} from './tab-filters';
import styles from './overview.module.css';
type Answer={answer_status:string;findings:{kind?:string;text:string;evidence:{label:string;value:string}[]}[];caveats:string[];clarification:string|null;applied?:string;proposal?:{plan:unknown;periods:string[];applied:string};queried?:{href:string;label:string;observed_until:string;expires_at:string}[];saved?:boolean;source:{href:string;result_id:string;observed_until:string|null;expires_at:string}};
// One question and its reply. `pending` shows the question at once while the reply is on its way.
type Turn={id:number;question:string;resultId:string;pending:boolean;plan?:unknown;answer?:Answer;error?:string};
type Chat={conversation_id:string;title:string;updated_at:string};
const statusText:Record<string,string>={insufficient_data:'This report does not contain enough data to answer.',unsupported:'The assistant cannot answer this question.',clarification:'Please clarify the question.',proposal:'This needs figures outside the open report:'};
const time=(v:string|null)=>v?new Date(v).toLocaleString('en-GB',{timeZone:'Asia/Ho_Chi_Minh'}):'—';
const unavailable='AI explanation is unavailable. The report remains available.';

// Owner decision 2026-12-22: chats are saved per account like Storefront Dony AI, replacing MFG-11 §5.7 page-memory-only.
export function ExplainPanel({open,resultId,stage,waitingState,chips,suggestions,queries,onClose}:{open:boolean;queries:boolean;stage?:string;waitingState?:string;resultId:string;chips:string[];suggestions:string[];onClose:()=>void}){
 const [question,setQuestion]=useState(''),[turns,setTurns]=useState<Turn[]>([]),[denied,setDenied]=useState('');
 const submitting=useRef(false),nextId=useRef(1),last=useRef<HTMLDivElement>(null);
 const memory=useContext(AnalyticsFilters),loaded=useRef(false);
 const [chatId,setChatId]=useState<string>(),[chats,setChats]=useState<Chat[]>([]),[showHistory,setShowHistory]=useState(false),[loading,setLoading]=useState(false),[historyError,setHistoryError]=useState('');
 const latest=turns[turns.length-1],busy=loading||turns.some(t=>t.pending);
 const selectChat=(id:string)=>{memory.current.chat=id;setChatId(id);};
 // Runs when a question is sent and again when its reply lands, so the newest exchange stays in view.
 useEffect(()=>{
  if(!latest)return;
  const calm=window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  last.current?.scrollIntoView({block:'start',behavior:calm?'auto':'smooth'});
 },[latest?.id,latest?.pending]);// eslint-disable-line react-hooks/exhaustive-deps
 async function loadChat(id?:string,signal?:AbortSignal){
  setLoading(true);setHistoryError('');
  try{
   const response=await fetch(`/api/admin/analytics/explain${id?`?conversation_id=${id}`:''}`,{cache:'no-store',signal}),body=await response.json();
   if(signal?.aborted)return;
   if(!response.ok)throw Error(body.error?.message);
   if(body.conversation_id)selectChat(body.conversation_id);
   const restored:Turn[]=body.exchanges.map((e:{question:string;answer:Answer})=>({id:nextId.current++,question:e.question,resultId:e.answer.source.result_id,pending:false,answer:e.answer}));
   // Reopening after a failed load must not drop what was asked meanwhile.
   setTurns(old=>signal&&old.length?old:restored);
   setChats(body.conversations);setShowHistory(false);loaded.current=true;
  }catch{if(!signal?.aborted)setHistoryError('Chat history could not be loaded. Close and reopen the chat to retry.');}
  finally{if(!signal?.aborted)setLoading(false);}
 }
 // First opening restores the chat in use before a tab change, otherwise the account's latest one.
 useEffect(()=>{
  if(!open||loaded.current)return;
  const abort=new AbortController();void loadChat(memory.current.chat,abort.signal);
  return()=>abort.abort();
 },[open]);// eslint-disable-line react-hooks/exhaustive-deps
 // The first saved answer creates the chat, so an empty chat never reaches the list.
 const newChat=()=>{selectChat(crypto.randomUUID());setTurns([]);setDenied('');setShowHistory(false);document.getElementById('analytics-question')?.focus();};
 async function send(text:string,retry?:Turn,plan?:unknown){
  if(submitting.current)return;
  submitting.current=true;setDenied('');
  const conversation=chatId??crypto.randomUUID();if(!chatId)selectChat(conversation);
  // A proposal belongs to the report it was made for, even when the page has moved on.
  const turn:Turn=retry?{...retry,plan,pending:true,error:undefined}:{id:nextId.current++,question:text,resultId,pending:true};
  const history=turns.filter(t=>t.id!==turn.id&&t.answer).slice(-3).map(t=>t.question);
  const settle=(change:Partial<Turn>)=>setTurns(list=>list.map(t=>t.id===turn.id?{...t,...change,pending:false}:t));
  setTurns(list=>retry?list.map(t=>t.id===turn.id?turn:t):[...list,turn]);
  try{
   const response=await fetch('/api/admin/analytics/explain',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({result_id:turn.resultId,question:text,conversation_id:conversation,...(plan?{plan}:{stage,waiting_state:waitingState||undefined,...(history.length?{history}:{})})})});
   const body=await response.json();
   if(response.status===401||response.status===403){setTurns([]);setChats([]);setDenied(body.error?.message??unavailable);}
   else if(!response.ok)settle({error:body.error?.message??unavailable});
   else{
    settle({answer:body,plan:undefined});
    if(body.saved)setChats(list=>[{conversation_id:conversation,title:list.find(c=>c.conversation_id===conversation)?.title??text,updated_at:new Date().toISOString()},...list.filter(c=>c.conversation_id!==conversation)]);
   }
  }catch{settle({error:unavailable});}
  finally{submitting.current=false;}
 }
 const submit=()=>{const text=question.trim();if(text.length<3||busy)return;setQuestion('');void send(text);};
 return <>
  <div className={styles.aiHead}><h2>Analyze with AI</h2><button type="button" className={styles.close} aria-label="Close AI panel" onClick={onClose}><Icon name="close" /></button></div>
  <div className={styles.chatNav}>
   <button type="button" className={styles.historyToggle} aria-expanded={showHistory} aria-controls="analytics-chat-history" onClick={()=>setShowHistory(v=>!v)}>{showHistory?'← Back to chat':'Chat history'}</button>
   <button type="button" className={styles.newChat} disabled={busy} onClick={newChat}><span aria-hidden="true">+</span><span>New chat</span></button>
  </div>
  {historyError&&<p role="alert" className={styles.error}>{historyError}</p>}
  {showHistory&&<section id="analytics-chat-history" className={styles.chatList} aria-label="Saved conversations">
   <h3>Saved conversations</h3>
   {chats.length?<ul>{chats.map(c=><li key={c.conversation_id}><button type="button" disabled={busy} aria-current={c.conversation_id===chatId?'true':undefined} onClick={()=>void loadChat(c.conversation_id)}><strong data-no-translate>{c.title}</strong><time dateTime={c.updated_at}>{time(c.updated_at)}</time></button></li>)}</ul>:<p className={styles.muted}>No saved conversations yet.</p>}
  </section>}
  <div className={styles.chatView} hidden={showHistory}>
  <div className={styles.chips}>{chips.map(c=><span key={c}>{c}</span>)}</div>
  <p className={styles.info}>ⓘ Chats are saved to your account. The AI never sees customer records; every number comes from a saved report.</p>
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
    {a.queried?a.queried.map(q=><div key={q.href} className={styles.source}><strong>Source:</strong> <a href={q.href}>{q.label}</a> · Observed through {time(q.observed_until)} · Expires {time(q.expires_at)}</div>):!a.proposal&&<div className={styles.source}><strong>Source:</strong> <a href={a.source.href}>Saved report {a.source.result_id.slice(0,8)}</a> · Observed through {time(a.source.observed_until)}{a.source.expires_at&&<> · Expires {time(a.source.expires_at)}</>}</div>}
    {a.saved===false&&<p className={styles.muted}>This answer could not be saved to your chat history.</p>}
   </article>}
  </div>;})}</div>
  {denied&&<p role="alert" className={styles.error}>{denied}</p>}
  <div className={styles.composer}>
   <div className={`${styles.suggest} ${turns.length?styles.compact:''}`} role="group" aria-label="Suggested questions">{suggestions.map(s=><button key={s} type="button" disabled={busy} onClick={e=>void send(e.currentTarget.textContent??s)}>{s}</button>)}</div>
   <form className={styles.ask} onSubmit={e=>{e.preventDefault();submit();}}>
    <label className="visually-hidden" htmlFor="analytics-question">Question</label>
    {/* Stays enabled while waiting so focus and the next draft survive; isComposing protects Vietnamese input methods. */}
    <textarea id="analytics-question" value={question} maxLength={500} rows={1} onChange={e=>setQuestion(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();submit();}}} placeholder="Ask about these metrics…"/>
    <button type="submit" aria-label="Send question" disabled={busy||question.trim().length<3}><Icon name="send" /></button>
   </form>
   <p className={styles.muted}>{queries?'ⓘ You can name another period or product and ask follow-up questions. The report on screen does not change.':'ⓘ Answers use the period of the saved report.'}</p>
  </div>
  </div>
 </>;
}
