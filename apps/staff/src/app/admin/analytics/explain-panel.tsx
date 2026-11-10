'use client';
import {useState} from 'react';
import styles from './overview.module.css';
type Answer={question:string;answer_status:string;findings:{kind?:string;text:string;evidence:{label:string;value:string}[]}[];caveats:string[];clarification:string|null;source:{result_id:string;observed_until:string|null}};
const statusText:Record<string,string>={insufficient_data:'Chưa đủ dữ liệu trong báo cáo này để trả lời.',unsupported:'Câu hỏi cần bộ lọc hoặc dữ liệu khác. Hãy đổi bộ lọc, làm mới báo cáo rồi hỏi lại.',clarification:'Cần làm rõ câu hỏi.'};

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
  <h2>Hỏi AI về báo cáo này</h2>
  <p>AI chỉ đọc số liệu tổng hợp của báo cáo đang xem. Mọi con số hiển thị được lấy từ báo cáo, không do AI tự tạo. Câu hỏi và câu trả lời không được lưu.</p>
  <form onSubmit={e=>{e.preventDefault();if(question.trim().length>=3)void ask();}}>
   <label>Câu hỏi <textarea value={question} maxLength={500} rows={2} disabled={busy} onChange={e=>setQuestion(e.target.value)} placeholder="Ví dụ: Vì sao tiền thu ròng khác doanh thu?"/></label>
   <button type="submit" disabled={busy||question.trim().length<3}>{busy?'Đang hỏi…':'Hỏi'}</button>
  </form>
  {error&&<p role="alert">{error}</p>}
  {answers.map((a,i)=><article key={i} aria-live={i===0?'polite':undefined}>
   <h3>{a.question}</h3>
   {a.source.result_id!==resultId&&<p><strong>Câu trả lời thuộc báo cáo trước</strong>, không phải báo cáo đang hiển thị.</p>}
   {statusText[a.answer_status]&&<p>{statusText[a.answer_status]}</p>}
   {a.clarification&&<p>{a.clarification}</p>}
   <ul>{a.findings.map((f,j)=><li key={j}>{f.text}<small> — Nguồn: {f.evidence.map(e=>`${e.label}: ${e.value}`).join('; ')}</small></li>)}</ul>
   {a.caveats.length>0&&<details><summary>Lưu ý</summary><ul>{a.caveats.map((c,j)=><li key={j}>{c}</li>)}</ul></details>}
   <p><small>Báo cáo nguồn quan sát đến {a.source.observed_until?new Date(a.source.observed_until).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):'—'}.</small></p>
  </article>)}
 </section>;
}
