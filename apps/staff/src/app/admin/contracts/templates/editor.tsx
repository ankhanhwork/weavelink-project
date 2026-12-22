"use client";
import {confirmDialog} from "../../../../../../../packages/auth/src/confirm-dialog";
import {useEffect,useRef,useState} from "react";
import {UnsavedGuard,leaveTo} from "@weavelink/auth/unsaved-guard";
import { StatusBadge } from "../../../staff-status-badge";
import {TEMPLATE_BODY_MAX,TEMPLATE_NAME_MAX,TEMPLATE_PLACEHOLDERS,templatePlaceholders,validateTemplate} from "../../../../../../../packages/domain/orders/contract-template";

// S44 (create) and S45 (edit): plain text with allowlisted placeholders; every save is a new immutable version.
// The PDF preview is rendered by the same server code that generates the Customer's contract. Sales open it read-only.
// Owner request 2026-12-17: one language per template, terms from page 2, fixed sample preview, version history with restore.
type Language="vi"|"en";
type Template={template_id:string;name:string;status:string;language:Language;latest_version:number;active_version:number|null;version:number};
type Version={version:number;name:string;body:string;created_at:string;restored_from_version:number|null};
type PreviewOrder={order_id:string;order_number:string;buyer_legal_name:string};
export const LANGUAGES:Record<Language,string>={vi:"Tiếng Việt",en:"English"};
const SAMPLE="sample";
const when=(t:string)=>new Date(t).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"});

export function TemplateEditor({templateId,sales=false}:{templateId?:string;sales?:boolean}){
 const scope=sales?"?scope=sales":"",base=sales?"/consultant/contracts":"/admin/contracts";
 const[template,setTemplate]=useState<Template|null>(null),[versions,setVersions]=useState<Version[]>([]),[name,setName]=useState(""),[body,setBody]=useState(""),[language,setLanguage]=useState<Language|"">("");
 const[orders,setOrders]=useState<PreviewOrder[]>([]),[orderId,setOrderId]=useState(SAMPLE),[viewing,setViewing]=useState<Version|null>(null);
 const[pdfUrl,setPdfUrl]=useState(""),[pdfError,setPdfError]=useState(""),[pdfBusy,setPdfBusy]=useState(false);
 const[error,setError]=useState(""),[fields,setFields]=useState<Record<string,string>>({}),[busy,setBusy]=useState(false),[loaded,setLoaded]=useState(!templateId);
 const area=useRef<HTMLTextAreaElement>(null),key=useRef<{payload:string;key:string}|null>(null);
 useEffect(()=>{fetch(`/api/admin/contracts${scope}`,{cache:"no-store"}).then(r=>r.json()).then(b=>setOrders(b.preview_orders??[])).catch(()=>{});
  if(templateId)fetch(`/api/admin/contracts/templates/${templateId}${scope}`,{cache:"no-store"}).then(async r=>{const b=await r.json();if(!r.ok)throw Error(`${b.error.code}: ${b.error.message}`);setTemplate(b.template);setLanguage(b.template.language);setVersions(b.versions);setName(b.versions[0]?.name??b.template.name);setBody(b.versions[0]?.body??"");setLoaded(true);}).catch(e=>{setError(e.message);setLoaded(true);});},[templateId]);// eslint-disable-line react-hooks/exhaustive-deps
 const readOnly=sales||template?.status==="Archived"||!!viewing,shownName=viewing?.name??name,shownBody=viewing?.body??body;
 const local=validateTemplate(name,body),used=templatePlaceholders(body),dirty=!!template&&(name!==versions[0]?.name||body!==versions[0]?.body),canManage=!sales&&template?.status!=="Archived";
 const previewVersion=viewing?viewing.version:dirty||!template?(template?.latest_version??0)+1:template.latest_version;
 // Debounced so typing does not render a PDF per keystroke; the old object URL is released when a new one replaces it.
 useEffect(()=>{if(!language||Object.keys(validateTemplate(shownName,shownBody)).length){setPdfUrl("");setPdfBusy(false);return;}setPdfBusy(true);const c=new AbortController(),t=setTimeout(async()=>{try{
  const r=await fetch(`/api/admin/contracts/templates${scope}`,{method:"POST",signal:c.signal,headers:{"content-type":"application/json"},body:JSON.stringify({action:"preview",format:"pdf",name:shownName,template_body:shownBody,order_id:orderId,language,version:previewVersion})});
  if(!r.ok){const b=await r.json();throw Error(`${b.error.code}: ${b.error.message}`);}setPdfError("");setPdfUrl(URL.createObjectURL(await r.blob()));}catch(e){if(!c.signal.aborted)setPdfError(e instanceof Error?e.message:"PDF preview failed.");}finally{if(!c.signal.aborted)setPdfBusy(false);}},800);
  return()=>{clearTimeout(t);c.abort();};},[shownBody,shownName,orderId,language,previewVersion]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>()=>{if(pdfUrl)URL.revokeObjectURL(pdfUrl);},[pdfUrl]);
 const preview=useRef<HTMLIFrameElement>(null);
 // Chromium moves focus into its PDF viewer without matching :focus on the iframe.
 useEffect(()=>{
  const frame=preview.current;
  if(!frame)return;
  const sync=()=>frame.toggleAttribute("data-focused",document.activeElement===frame);
  let pending=0;
  const onBlur=()=>{pending=requestAnimationFrame(sync);};
  window.addEventListener("blur",onBlur);
  document.addEventListener("focusin",sync);
  return()=>{cancelAnimationFrame(pending);window.removeEventListener("blur",onBlur);document.removeEventListener("focusin",sync);};
 },[pdfUrl]);
 function insert(p:string){const el=area.current,token=`{{${p}}}`;if(!el){setBody(b=>b+token);return;}const s=el.selectionStart,e=el.selectionEnd;setBody(b=>b.slice(0,s)+token+b.slice(e));requestAnimationFrame(()=>{el.focus();el.setSelectionRange(s+token.length,s+token.length);});}
 async function send(action:string,extra:Record<string,unknown>,then?:string|"reload"){
  const payload=JSON.stringify({action,...extra});if(key.current?.payload!==payload)key.current={payload,key:crypto.randomUUID()};// retries reuse the key only for the identical payload
  setBusy(true);setError("");setFields({});try{const r=await fetch("/api/admin/contracts/templates",{method:"POST",headers:{"content-type":"application/json","Idempotency-Key":key.current.key},body:payload}),b=await r.json();if(!r.ok){setFields(b.error.field_errors??{});throw Error(`${b.error.code}: ${b.error.message} · ${b.error.request_id}`);}
   if(then==="reload"){location.reload();return;}if(then){leaveTo(then);return;}location.assign(template?`${base}/templates/${template.template_id}/edit`:`${base}/templates/${b.template_id}/edit`);}
  catch(e){setError(e instanceof Error?e.message:"Saving failed.");}finally{setBusy(false);}}
 const save=(publish:boolean,then?:string)=>template?send(publish?"publish":"save_version",publish?{template_id:template.template_id,expected_version:template.version}:{template_id:template.template_id,expected_version:template.version,name,template_body:body},then):send("create",{name,template_body:body,publish,language},then);
 async function restore(v:Version){if(!template||!await confirmDialog(`Restore v${v.version} as new version v${template.latest_version+1}? History is kept; publish it afterwards to use it for new contracts.`))return;
  void send("restore_version",{template_id:template.template_id,expected_version:template.version,from_version:v.version},"reload");}
 if(!loaded)return <p role="status">Loading template…</p>;
 const err=(k:string)=>fields[k]??(k==="name"&&name?local.name:k==="template_body"&&body?local.template_body:undefined);
 const latest=versions[0],hasDraft=!!template&&template.active_version!==template.latest_version;
 return <>
  <UnsavedGuard dirty={canManage&&(template?dirty:!!(name||body))} canSave={!busy&&canManage&&!!language&&!Object.keys(local).length} onSave={to=>save(false,to)}/>
  <div className="staff-order-head"><div><h1>{sales?"Contract template":template?"Edit contract template":"New contract template"}</h1>
   <p>{sales?"Read-only. Only Sales Admin can create or edit templates.":"Page 1 of the contract is filled automatically from the order (parties, products, amounts, payment). This template is the contract terms, printed from page 2, followed by the confirmation block."}</p></div>
   {template&&<div className="staff-template-meta"><StatusBadge status={template.status}/><span className="staff-template-lang">{LANGUAGES[template.language]}</span><span>{(template.active_version?`Active v${template.active_version}`:"Not published")+(hasDraft?` · latest v${template.latest_version} not published`:"")}</span></div>}</div>
  {error&&<p role="alert" className="staff-order-alert">{error}</p>}
  {viewing&&<p className="staff-template-viewing" role="status"><span>{`Viewing v${viewing.version} from ${when(viewing.created_at)} (read-only).`}</span>{canManage&&viewing.version!==latest?.version&&<button className="staff-planning-primary" disabled={busy} onClick={()=>restore(viewing)}>{`Restore as v${template!.latest_version+1}`}</button>}<button className="staff-order-outline" onClick={()=>setViewing(null)}>{dirty?"Back to my edits":`Back to latest v${latest?.version}`}</button></p>}
  <div className="staff-template-layout">
   <div className="staff-order-column">
    <section className="staff-order-card staff-template-details">
     <label className="staff-template-name"><b>Template name <i aria-hidden="true">*</i></b><span><input aria-label="Template name" value={shownName} maxLength={TEMPLATE_NAME_MAX} disabled={readOnly} aria-invalid={!!err("name")} aria-describedby="template-name-error" onChange={e=>setName(e.target.value)}/><small>{shownName.length} / {TEMPLATE_NAME_MAX}</small></span></label>{err("name")&&<p id="template-name-error" className="staff-template-error">{err("name")}</p>}
     <fieldset className="staff-template-lang-pick" disabled={!!template||sales}><legend>Contract language <i aria-hidden="true">*</i></legend>
      {(Object.keys(LANGUAGES) as Language[]).map(l=><label key={l} className={language===l?"is-on":undefined}><input type="radio" name="contract-language" value={l} checked={language===l} onChange={()=>setLanguage(l)}/><b>{LANGUAGES[l]}</b><small>{l==="vi"?"Hợp đồng bằng tiếng Việt":"Contract in English"}</small></label>)}</fieldset>
     <p className="staff-order-muted">{template?"The language is fixed for this template. Create another template for the other language.":"The whole PDF (order summary, payment, signatures and these terms) is printed in this language. It cannot be changed later."}</p>{err("language")&&<p className="staff-template-error">{err("language")}</p>}
    </section>
    <section className="staff-order-card"><div className="staff-contract-head"><h2>Contract terms · page 2 onwards</h2><small>{viewing?`v${viewing.version} · read-only`:template?(dirty?"Unsaved changes":`Saved · v${template.latest_version}`):"Draft · not saved"}</small></div>
     <p className="staff-order-muted">{language==="en"?'Plain text. Start each article on its own line, for example "ARTICLE 1. PARTIES", so it prints as a heading. Do not repeat the order summary: page 1 already shows it.':'Plain text. Start each article on its own line, for example "ĐIỀU 1. CÁC BÊN", so it prints as a heading. Do not repeat the order summary: page 1 already shows it.'}</p>
     <textarea ref={area} className="staff-template-body" value={shownBody} maxLength={TEMPLATE_BODY_MAX} disabled={readOnly} aria-label="Contract terms" aria-invalid={!!err("template_body")} onChange={e=>setBody(e.target.value)} rows={18}/>
     <div className="staff-template-count"><small>{shownBody.length.toLocaleString("en-US")} / {TEMPLATE_BODY_MAX.toLocaleString("en-US")}</small></div>
     {!viewing&&(err("template_body")?<p className="staff-template-error" role="alert">{err("template_body")}</p>:body&&<ul className="staff-template-checks"><li>{`✓ ${used.length} placeholder${used.length===1?"":"s"}, all allowlisted`}</li><li>✓ No scripts or HTML</li></ul>)}
    </section>
    {!readOnly&&<section className="staff-order-card"><h2>Placeholders</h2><p className="staff-order-muted">Click to insert at the cursor. Values come only from the order, customer and address snapshots, in the template's language.</p><div className="staff-template-chips">{TEMPLATE_PLACEHOLDERS.map(p=><button key={p} onClick={()=>insert(p)}>{`{{${p}}}`} <b aria-hidden="true">+</b></button>)}</div></section>}
    {versions.length>0&&<section className="staff-order-card"><h2>Version history</h2><p className="staff-order-muted">Every save is a new version; nothing is overwritten. Contracts keep the version they were generated with. Restoring copies an old version into a new one.</p>
     <div className="staff-planning-table" role="region" aria-label="Version history" tabIndex={0}><table><thead><tr>{["Version","Saved","Note",""].map(h=><th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{versions.map(v=><tr key={v.version} className={viewing?.version===v.version?"is-viewing":undefined}>
      <td><b>{`v${v.version}`}</b> {template?.active_version===v.version&&<StatusBadge status="Active"/>}</td><td>{when(v.created_at)}</td>
      <td>{[v.version===latest?.version&&template?.active_version!==v.version?"Latest, not published":"",v.restored_from_version?`Restored from v${v.restored_from_version}`:"",v.name!==versions[versions.indexOf(v)+1]?.name&&versions.indexOf(v)<versions.length-1?`Renamed: ${v.name}`:""].filter(Boolean).join(" · ")||"—"}</td>
      <td className="staff-template-version-actions">{viewing?.version===v.version?<span>Viewing</span>:<button className="staff-order-outline" onClick={()=>setViewing(v.version===latest?.version&&!dirty?null:v)}>View</button>}{canManage&&v.version!==latest?.version&&<button className="staff-order-outline" disabled={busy} onClick={()=>restore(v)}>Restore</button>}</td></tr>)}</tbody></table></div></section>}
   </div>
   <aside className="staff-order-column staff-template-aside">
    <section className="staff-order-card"><div className="staff-contract-head"><h2>PDF preview</h2></div>
     <label className="staff-template-preview-source">Preview with<select value={orderId} onChange={e=>setOrderId(e.target.value)}><option value={SAMPLE}>Fixed sample data · SO-MAU-0001</option>{orders.map(o=><option key={o.order_id} value={o.order_id}>{`${o.order_number} · ${o.buyer_legal_name}`}</option>)}</select></label>
     <p className="staff-order-muted">{language==="en"?'The same renderer as the contract sent to the Customer, marked "PREVIEW". The fixed sample stays the same, so versions are easy to compare. Nothing is saved.':'The same renderer as the contract sent to the Customer, marked "BẢN XEM TRƯỚC". The fixed sample stays the same, so versions are easy to compare. Nothing is saved.'}</p>
     {!language?<p className="staff-order-muted" role="status">Choose the contract language to see the PDF.</p>:Object.keys(validateTemplate(shownName,shownBody)).length?<p className="staff-order-muted" role="status">Enter a name and valid contract terms to see the PDF.</p>:<>
      {pdfError&&!pdfBusy&&<p role="alert" className="staff-order-alert">{pdfError}</p>}
      <div className="staff-template-pdf-wrap" aria-busy={pdfBusy}>{pdfUrl?<iframe ref={preview} className="staff-template-pdf" src={pdfUrl} title="Contract PDF preview"/>:<div className="staff-template-pdf"/>}
       {pdfBusy&&<div className="staff-template-pdf-loading" role="status"><span className="staff-spinner" aria-hidden="true"/><b>The PDF is loading…</b><small>Please wait a few seconds.</small></div>}</div>
      {pdfUrl&&!pdfBusy&&<a className="staff-order-outline" href={pdfUrl} target="_blank" rel="noreferrer">Open PDF in new tab</a>}</>}</section>
   </aside>
  </div>
  {canManage&&!viewing&&<div className="staff-template-footer"><p>{template?(dirty?`Saving creates v${template.latest_version+1}. Publish it to use it for new contracts.`:hasDraft?`v${template.latest_version} is saved but not published. New contracts still use ${template.active_version?`v${template.active_version}`:"no version"}.`:"The latest version is published."):"New templates start as Draft. No contract is created."}</p>
   <a className="staff-order-outline" href={`${base}?tab=templates`}>Cancel</a>
   <button className="staff-order-outline" disabled={busy||!language||Object.keys(local).length>0||(!!template&&!dirty)} onClick={()=>save(false)}>{template?`Save as v${template.latest_version+1}`:"Save draft"}</button>
   <button className="staff-planning-primary" disabled={busy||!language||(template?dirty||!hasDraft:Object.keys(local).length>0)} title={template&&dirty?"Save the new version before publishing.":undefined} onClick={()=>save(true)}>{template?`Publish v${template.latest_version}`:"Save and publish"}</button>
  </div>}
 </>;
}
