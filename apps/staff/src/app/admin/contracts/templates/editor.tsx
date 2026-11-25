"use client";
import {useEffect,useRef,useState} from "react";
import {UnsavedGuard,leaveTo} from "@weavelink/auth/unsaved-guard";
import { StatusBadge } from "../../../staff-status-badge";
import { useGlidingInk } from "../../../ink-tabs";
import {TEMPLATE_BODY_MAX,TEMPLATE_NAME_MAX,TEMPLATE_PLACEHOLDERS,templatePlaceholders,validateTemplate} from "../../../../../../../packages/domain/orders/contract-template";

// S44 (create) and S45 (edit): plain text with allowlisted placeholders; every save is a new immutable version.
type Template={template_id:string;name:string;status:string;latest_version:number;active_version:number|null;version:number};
type Version={version:number;name:string;body:string;created_at:string};
type PreviewOrder={order_id:string;order_number:string;buyer_legal_name:string};

export function TemplateEditor({templateId}:{templateId?:string}){
 const[template,setTemplate]=useState<Template|null>(null),[versions,setVersions]=useState<Version[]>([]),[name,setName]=useState(""),[body,setBody]=useState(""),[orders,setOrders]=useState<PreviewOrder[]>([]),[orderId,setOrderId]=useState("");
 const[preview,setPreview]=useState(""),[tab,setTab]=useState<"edit"|"preview">("edit"),[error,setError]=useState(""),[fields,setFields]=useState<Record<string,string>>({}),[busy,setBusy]=useState(false),[loaded,setLoaded]=useState(!templateId);
 const tabsRef=useRef<HTMLDivElement>(null);useGlidingInk(tabsRef,[tab]);
 const area=useRef<HTMLTextAreaElement>(null),key=useRef<{payload:string;key:string}|null>(null);
 useEffect(()=>{fetch("/api/admin/contracts",{cache:"no-store"}).then(r=>r.json()).then(b=>{setOrders(b.preview_orders??[]);setOrderId(o=>o||b.preview_orders?.[0]?.order_id||"");}).catch(()=>{});
  if(templateId)fetch(`/api/admin/contracts/templates/${templateId}`,{cache:"no-store"}).then(async r=>{const b=await r.json();if(!r.ok)throw Error(`${b.error.code}: ${b.error.message}`);setTemplate(b.template);setVersions(b.versions);setName(b.versions[0]?.name??b.template.name);setBody(b.versions[0]?.body??"");setLoaded(true);}).catch(e=>{setError(e.message);setLoaded(true);});},[templateId]);
 const local=validateTemplate(name,body),used=templatePlaceholders(body),archived=template?.status==="Archived",dirty=!!template&&(name!==versions[0]?.name||body!==versions[0]?.body);
 async function renderPreview(){if(!orderId||Object.keys(local).length){setPreview("");return;}const r=await fetch("/api/admin/contracts/templates",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"preview",name,template_body:body,order_id:orderId})}),b=await r.json();setPreview(r.ok?b.text:`${b.error.code}: ${b.error.message}`);}
 useEffect(()=>{const t=setTimeout(()=>{void renderPreview();},400);return()=>clearTimeout(t);},[body,name,orderId]);// eslint-disable-line react-hooks/exhaustive-deps
 function insert(p:string){const el=area.current,token=`{{${p}}}`;if(!el){setBody(b=>b+token);return;}const s=el.selectionStart,e=el.selectionEnd;setBody(b=>b.slice(0,s)+token+b.slice(e));requestAnimationFrame(()=>{el.focus();el.setSelectionRange(s+token.length,s+token.length);});}
 async function send(action:string,extra:Record<string,unknown>,then?:string){
  const payload=JSON.stringify({action,...extra});if(key.current?.payload!==payload)key.current={payload,key:crypto.randomUUID()};// retries reuse the key only for the identical payload
  setBusy(true);setError("");setFields({});try{const r=await fetch("/api/admin/contracts/templates",{method:"POST",headers:{"content-type":"application/json","Idempotency-Key":key.current.key},body:payload}),b=await r.json();if(!r.ok){setFields(b.error.field_errors??{});throw Error(`${b.error.code}: ${b.error.message} · ${b.error.request_id}`);}if(then){leaveTo(then);return;}location.assign("/admin/contracts?tab=templates");}
  catch(e){setError(e instanceof Error?e.message:"Saving failed.");}finally{setBusy(false);}}
 const save=(publish:boolean,then?:string)=>template?send(publish?"publish":"save_version",publish?{template_id:template.template_id,expected_version:template.version}:{template_id:template.template_id,expected_version:template.version,name,template_body:body},then):send("create",{name,template_body:body,publish},then);
 if(!loaded)return <p role="status">Loading template…</p>;
 const err=(k:string)=>fields[k]??(k==="name"&&name?local.name:k==="template_body"&&body?local.template_body:undefined);
 return <>
  <UnsavedGuard dirty={template?dirty:!!(name||body)} canSave={!busy&&!archived&&!Object.keys(local).length} onSave={to=>save(false,to)}/>
  <div className="staff-order-head"><div><h1>{template?"Edit contract template":"New contract template"}</h1><p>Plain text with allowlisted placeholders only. Scripts and HTML are rejected.{template&&` Saving creates version ${template.latest_version+1}; contracts keep the version they used.`}</p></div>{template&&<p className="staff-order-muted"><StatusBadge status={template.status}/> <span>v{template.latest_version}{template.active_version&&template.active_version!==template.latest_version?` (active v${template.active_version})`:""}</span></p>}</div>
  {error&&<p role="alert" className="staff-order-alert">{error}</p>}
  <div className="staff-template-layout">
   <div className="staff-order-column">
    <section className="staff-order-card"><label className="staff-template-name"><b>Template name <i aria-hidden="true">*</i></b><span><input aria-label="Template name" value={name} maxLength={TEMPLATE_NAME_MAX} disabled={archived} aria-invalid={!!err("name")} aria-describedby="template-name-error" onChange={e=>setName(e.target.value)}/><small>{name.length} / {TEMPLATE_NAME_MAX}</small></span></label>{err("name")&&<p id="template-name-error" className="staff-template-error">{err("name")}</p>}</section>
    <section className="staff-order-card"><h2>Template body</h2><p className="staff-order-muted">Insert placeholders from the list. Unknown placeholders block saving.</p>
     <div ref={tabsRef} className="staff-template-tabs" role="tablist"><button role="tab" aria-selected={tab==="edit"} onClick={()=>setTab("edit")}>Edit</button><button role="tab" aria-selected={tab==="preview"} onClick={()=>setTab("preview")}>Preview</button><small>{template?(dirty?"Unsaved changes":`Saved · v${template.latest_version}`):"Draft · not saved"}</small></div>
     {tab==="edit"?<textarea ref={area} className="staff-template-body" value={body} maxLength={TEMPLATE_BODY_MAX} disabled={archived} aria-label="Template body" aria-invalid={!!err("template_body")} onChange={e=>setBody(e.target.value)} rows={16}/>:<pre className="staff-template-preview">{preview||"Choose an order and enter a valid body to preview."}</pre>}
     {err("template_body")?<p className="staff-template-error" role="alert">{err("template_body")}</p>:body&&<ul className="staff-template-checks"><li>✓ {used.length} placeholder{used.length===1?"":"s"}, all allowlisted</li><li>✓ No scripts or HTML</li></ul>}
    </section>
   </div>
   <aside className="staff-order-column">
    <section className="staff-order-card"><h2>Allowed placeholders</h2><p className="staff-order-muted">Values come only from the order, customer and address snapshots.</p><div className="staff-template-chips">{TEMPLATE_PLACEHOLDERS.map(p=><button key={p} disabled={archived||tab!=="edit"} onClick={()=>insert(p)}>{`{{${p}}}`} <b aria-hidden="true">+</b></button>)}</div></section>
    <section className="staff-order-card"><div className="staff-contract-head"><h2>Preview</h2><label>Order<select value={orderId} onChange={e=>setOrderId(e.target.value)}>{orders.map(o=><option key={o.order_id} value={o.order_id}>{o.order_number} · {o.buyer_legal_name}</option>)}</select></label></div><p className="staff-order-muted">Rendered on the server from an authorized order snapshot. Nothing is saved.</p>
     <div className="staff-template-paper"><p><b>DONY</b> <small>Dony Garment Manufacturing</small></p><h3>{name||"Contract template"}</h3><pre>{preview||"—"}</pre></div></section>
    {versions.length>0&&<section className="staff-order-card"><h2>Versions</h2><ul className="staff-template-versions">{versions.map(v=><li key={v.version}>v{v.version} · {v.name}{template?.active_version===v.version?" · active":""} · {new Date(v.created_at).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})}</li>)}</ul></section>}
   </aside>
  </div>
  <div className="staff-template-footer"><p>{template?"Published versions never change. Publishing makes the latest version the one used for new contracts.":"New templates start as Draft. No contract is created."}</p>
   <a className="staff-order-outline" href="/admin/contracts?tab=templates">Cancel</a>
   {!archived&&<><button className="staff-order-outline" disabled={busy||Object.keys(local).length>0||(!!template&&!dirty)} onClick={()=>save(false)}>{template?"Save new version":"Save draft"}</button>
    <button className="staff-planning-primary" disabled={busy||(template?dirty||template.active_version===template.latest_version:Object.keys(local).length>0)} title={template&&dirty?"Save the new version before publishing.":undefined} onClick={()=>save(true)}>{template?`Publish v${template.latest_version}`:"Save and publish"}</button></>}
  </div>
 </>;
}
