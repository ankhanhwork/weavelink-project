'use client';
import {useEffect,useRef,useState} from 'react';
type Job={export_id:string;state:string;row_count:number|null;download_url?:string|null;expired?:boolean;error_code:string|null};
export function ExportPanel({resultId,datasets}:{resultId:string;datasets:string[]}){
 const [dataset,setDataset]=useState(datasets[0]??''),[format,setFormat]=useState('csv'),[job,setJob]=useState<Job|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const keys=useRef(new Map<string,string>()),controller=useRef<AbortController|null>(null);
 useEffect(()=>()=>controller.current?.abort(),[]);
 async function start(){
  controller.current?.abort();const pending=new AbortController();controller.current=pending;setBusy(true);setError('');setJob(null);
  const body=JSON.stringify({result_id:resultId,dataset,format});let key=keys.current.get(body);if(!key){key=crypto.randomUUID();keys.current.set(body,key);}
  try{
   const response=await fetch('/api/admin/analytics/exports',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':key},body,signal:pending.signal});
   const created=await response.json();if(!response.ok)throw Error(created.error?.message??'Export unavailable.');
   setJob(created);
   for(let i=0;i<40;i++){
    await new Promise(resolve=>setTimeout(resolve,1500));if(pending.signal.aborted)return;
    const status=await fetch(`/api/admin/analytics/exports/${created.export_id}`,{signal:pending.signal,cache:'no-store'}),value=await status.json();
    if(!status.ok){setJob(null);throw Error(value.error?.message??'Export unavailable.');}
    setJob(value);if(value.state==='Succeeded'||value.state==='Failed')return;
   }
   setError('The file is still processing. Select Export again to check the same request.');
  }catch(e){if(!pending.signal.aborted)setError(e instanceof Error?e.message:'Export unavailable.');}
  finally{if(!pending.signal.aborted)setBusy(false);}
 }
 if(!datasets.length)return <p>This saved result does not contain export data. Refresh the report to create a compatible result.</p>;
 return <section aria-label="Export saved report"><h2>Export this report</h2><p>Uses this saved report’s dates and data, even with unapplied filter changes.</p>
  <label>Dataset<select value={dataset} disabled={busy} onChange={e=>{setDataset(e.target.value);setJob(null);setError('');}}>{['revenue','orders','customers','funnel'].filter(d=>datasets.includes(d)).map(d=><option key={d} value={d}>{d==='revenue'?'Daily revenue and cash':d==='orders'?'Orders (by created date)':d==='funnel'?'Aggregate conversion':'New customers'}</option>)}</select></label>
  <label>Format<select value={format} disabled={busy} onChange={e=>{setFormat(e.target.value);setJob(null);setError('');}}><option value="csv">CSV</option><option value="xlsx">Excel (.xlsx)</option></select></label>
  <button type="button" disabled={busy} onClick={()=>void start()}>{busy?'Preparing…':'Export'}</button>
  {error&&<p role="alert">{error}</p>}
  {job&&<p role="status">{job.state==='Succeeded'?job.expired?'File expired. Create a fresh report to export again.':`${job.row_count??0} rows ready.`:job.state==='Failed'?`Export failed (${job.error_code}). Retry the same request for a temporary failure.`:'Preparing your file…'} {job.download_url&&<a href={job.download_url} download rel="noreferrer">Download file</a>}</p>}
 </section>;
}
