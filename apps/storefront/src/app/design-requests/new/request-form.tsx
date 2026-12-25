"use client";
import {Icon} from "@weavelink/auth/icon";
import {problemText} from "../../../lib/problem";
import {Problem} from "../../problem";
import type {Lang} from "@weavelink/auth/language";
import {confirmDialog} from "../../../../../../packages/auth/src/confirm-dialog";
import {Breadcrumbs} from "../../breadcrumbs";
import {contactTimes,requestFieldErrors,type ContactTime} from "../../../../../../packages/domain/design/request";
import {useEffect,useRef,useState} from "react";
import type {FormEvent} from "react";
import {artworkMime} from "../../../../../../packages/domain/design/image-type";
async function call(url:string,init?:RequestInit){const r=await fetch(url,{...init,cache:"no-store"}),b=await r.json();if(!r.ok)throw new Error(`${b.error.code}: ${b.error.message}${Object.entries(b.error.field_errors??{}).map(([field,message])=>` · ${field}: ${message}`).join("")} · ${b.error.request_id}`);return b;}
type Card={name:string;detail:string;image:string|null};
const MAX_FILES=5;
export function RequestForm({productId,card,lang}:{productId:string;card:Card|null;lang:Lang}){
  const vi=lang==="vi";
  const [name,setName]=useState(""),[requirements,setRequirements]=useState(""),[buyerType,setBuyerType]=useState(""),[company,setCompany]=useState(""),[phone,setPhone]=useState(""),[email,setEmail]=useState(""),[quantity,setQuantity]=useState(""),[files,setFiles]=useState<File[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(""),[dragging,setDragging]=useState(false),[sentTo,setSentTo]=useState(""),[contactTime,setContactTime]=useState<ContactTime>("Anytime"),[deadline,setDeadline]=useState(""),[submitted,setSubmitted]=useState(false),[unreadable,setUnreadable]=useState<string[]>([]);
  const staged=useRef<{id:string;ticket:string}[]|null>(null),mutation=useRef<{payload:string;key:string}|null>(null);
  useEffect(()=>{const c=new AbortController();call(`/api/designs/workspace?product_id=${productId}`,{signal:c.signal}).then(b=>setName(b.rules.name)).catch(e=>{if(!c.signal.aborted)setError(e.message);});return()=>c.abort();},[productId]);
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(busy)return;
    // Half-typed numbers and dates reach React as "", so ask the browser about those two fields.
    const form=e.currentTarget,bad=["estimated_quantity","requested_deadline"].filter(name=>(form.elements.namedItem(name) as HTMLInputElement).validity.badInput);
    setSubmitted(true);setUnreadable(bad);
    if(bad.length||Object.keys(errors).length){setError("Some details are missing or invalid. Check the highlighted fields.");requestAnimationFrame(()=>{const first=form.querySelector<HTMLElement>("[aria-invalid=true]");first?.focus({preventScroll:true});first?.scrollIntoView({block:"center"});});return;}
    setBusy(true);setError("");
    try{
      if(files.length&&!staged.current){
        const descriptors=[];for(const f of files){const mime=artworkMime(new Uint8Array(await f.slice(0,12).arrayBuffer()));if(!mime||!f.size||f.size>10485760)throw new Error("Use PNG/JPEG/WebP up to 10 MiB per reference.");descriptors.push({mime,size:f.size});}
        const {uploads}=await call("/api/designs/images",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"start",files:descriptors})});
        for(const [i,u] of uploads.entries()){const r=await fetch(u.url,{method:"PUT",headers:{"Content-Type":descriptors[i].mime,"x-upsert":"false"},body:files[i]});if(!r.ok)throw new Error("Reference upload failed. Retry submission; your requirements are preserved.");}
        staged.current=uploads.map((u:{id:string;ticket:string})=>({id:u.id,ticket:u.ticket}));
      }
      const payload=JSON.stringify({product_id:productId,buyer_type:buyerType,estimated_quantity:quantity?Number(quantity):null,contact_phone:phone,contact_email:email.trim(),preferred_contact_time:contactTime,company_name:buyerType==="BusinessBuyer"?company||null:null,requirements,requested_deadline:deadline||null,attachment_ids:(staged.current??[]).map(u=>u.id),upload_tickets:(staged.current??[]).map(u=>u.ticket)});
      if(mutation.current?.payload!==payload)mutation.current={payload,key:crypto.randomUUID()};
      const b=await call("/api/design-requests",{method:"POST",headers:{"Content-Type":"application/json","Idempotency-Key":mutation.current.key},body:payload});setSentTo(b.target_route);
    }catch(e){const message=problemText(e,"Request could not be submitted.");setError(message);if(message.startsWith("INVALID_UPLOAD:")){staged.current=null;mutation.current=null;}}finally{setBusy(false);}
  }
  function pick(list:FileList|null){const next=[...files,...Array.from(list??[])];if(next.length>MAX_FILES){setError(`Choose up to ${MAX_FILES} reference images.`);return;}setError("");setFiles(next);staged.current=null;mutation.current=null;}
  function remove(i:number){setFiles(files.filter((_,n)=>n!==i));staged.current=null;mutation.current=null;}
  const count=[...requirements.trim()].length;
  const errors:Record<string,string>=requestFieldErrors({buyer_type:buyerType,contact_phone:phone,contact_email:email,estimated_quantity:quantity,requirements,requested_deadline:deadline},new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Ho_Chi_Minh"}));
  if(unreadable.includes("estimated_quantity")&&!quantity)errors.estimated_quantity="Use a whole number from 1 to 100,000.";
  if(unreadable.includes("requested_deadline")&&!deadline)errors.requested_deadline="Choose a date at least 3 calendar days ahead.";
  const shown=(name:string)=>submitted?errors[name]:undefined;
  const mark=(name:string,also="")=>({name,"aria-invalid":!!shown(name),"aria-describedby":[also,shown(name)&&`err_${name}`].filter(Boolean).join(" ")||undefined});
  const problem=(name:string)=>shown(name)&&<small id={`err_${name}`} className="field-error">{shown(name)}</small>;
  // In-page dialog: embedded browsers auto-answer window.alert.
  const sent=sentTo&&<dialog className="dr-dialog" aria-labelledby="sent-title" ref={node=>{if(node&&!node.open)node.showModal();}} onCancel={e=>e.preventDefault()}><h2 id="sent-title">Request sent!</h2><p><span>Dony will contact you at</span> <b>{phone}</b>.</p><div className="dr-actions"><button type="button" className="dr-btn dr-primary" onClick={()=>window.location.assign(sentTo)}>View my request</button></div></dialog>;
  return <main className="design-page dr-page"><Breadcrumbs trail={[["Catalog","/catalog"],[card?.name||name||"Product",`/products/${productId}`],["Request a design"]]}/>
    <header className="dr-heading"><span/><h1>Request a design</h1><p>{vi?"Chia sẻ ý tưởng để đội ngũ Dony phát triển thành thiết kế sẵn sàng sản xuất.":"Share your ideas and let our design team turn them into a production-ready design."}</p></header>
    <div className="dr-layout"><form className="dr-card dr-form" onSubmit={submit} noValidate>
      <div className="dr-field"><span className="dr-label">1. Selected garment <i>*</i></span>
        <div className="dr-product">{card?.image?<img src={card.image} alt=""/>:<span className="dr-product-img"/>}<div><strong>{card?.name||name||"Loading product…"}</strong>{card?.detail&&<small>{card.detail}</small>}</div><a href={`/products/${productId}`}>{vi?"Đổi sản phẩm":"Change"}</a></div></div>
      <label className="dr-field"><span className="dr-label">Ordering for <i>*</i></span><select required {...mark("buyer_type")} disabled={busy} value={buyerType} onChange={e=>setBuyerType(e.target.value)}><option value="" disabled>Choose one</option><option value="BusinessBuyer">My company (uniforms for staff)</option><option value="Individual">Myself (individual, B2C)</option></select>{problem("buyer_type")}</label>
      {buyerType==="BusinessBuyer"&&<label className="dr-field"><span className="dr-label">Company name (optional)</span><input maxLength={200} disabled={busy} value={company} onChange={e=>setCompany(e.target.value)} autoComplete="organization"/></label>}
      <label className="dr-field"><span className="dr-label">Phone or Zalo number <i>*</i></span><input type="tel" required {...mark("contact_phone")} maxLength={20} disabled={busy} value={phone} onChange={e=>setPhone(e.target.value)} autoComplete="tel"/>{problem("contact_phone")}<small className="dr-hint">Our staff contact you on this number to discuss the design.</small></label><label className="dr-field"><span className="dr-label">Email <i>*</i></span><input type="email" required {...mark("contact_email")} maxLength={254} disabled={busy} value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email"/>{problem("contact_email")}<small className="dr-hint">{vi?"Nhân viên có thể liên hệ với bạn qua email này. Địa chỉ email sẽ được điền sẵn khi bạn đặt hàng.":"Our staff may write to you here about this request. Your order form is pre-filled with it."}</small></label><label className="dr-field"><span className="dr-label">Best time to contact you</span><select value={contactTime} onChange={e=>setContactTime(e.target.value as ContactTime)}>{Object.entries(contactTimes).map(([value,text])=><option key={value} value={value}>{text}</option>)}</select></label>
      <label className="dr-field"><span className="dr-label">Expected quantity (optional)</span><input type="number" {...mark("estimated_quantity")} min={1} max={100000} step={1} disabled={busy} value={quantity} onChange={e=>setQuantity(e.target.value)}/>{problem("estimated_quantity")}<small className="dr-hint">An estimate is enough. You set sizes and exact quantities when you order.</small></label>
      <label className="dr-field"><span className="dr-label">2. Requirements <i>*</i></span><span className="dr-textarea"><textarea required {...mark("requirements","requirements-count")} maxLength={10000} rows={6} disabled={busy} value={requirements} onChange={e=>setRequirements(e.target.value)} placeholder="Describe your design idea, style, colours, logo placement or inspiration…"/><small id="requirements-count" className={count>5000?"is-off":""}>{count} / 5000</small></span>{problem("requirements")}</label>
      <label className="dr-field"><span className="dr-label">3. Requested deadline (optional)</span><input type="date" {...mark("requested_deadline")} value={deadline} onChange={e=>setDeadline(e.target.value)} disabled={busy}/>{problem("requested_deadline")}<small className="dr-hint">{vi?"Chọn ngày cách hôm nay ít nhất 3 ngày theo lịch. Dony chưa cam kết đáp ứng ngày này.":"Must be at least 3 calendar days ahead. Not guaranteed."}</small></label>
      <div className="dr-field"><span className="dr-label">4. Reference images (optional)</span>
        <label className={`dr-drop${dragging?" is-over":""}`} onDragOver={e=>{e.preventDefault();setDragging(true);}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);if(!busy)pick(e.dataTransfer.files);}}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4m0 0-4 4m4-4 4 4M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"/></svg>
          <b>{vi?`Kéo thả tối đa ${MAX_FILES} ảnh vào đây hoặc bấm để tải lên`:`Drag and drop up to ${MAX_FILES} images here or click to upload`}</b><small>{vi?`PNG, JPEG, WebP (tối đa 10 MiB mỗi tệp, tối đa ${MAX_FILES} tệp)`:`PNG, JPEG, WebP (max 10 MiB each, up to ${MAX_FILES} files)`}</small>
          <input type="file" multiple accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={e=>{pick(e.target.files);e.target.value="";}}/></label>
        {files.length>0&&<ul className="dr-files">{files.map((f,i)=><li key={`${i}-${f.name}`}><span>{f.name}</span><small>{(f.size/1048576).toFixed(1)} MB</small><button type="button" aria-label={`Remove ${f.name}`} disabled={busy} onClick={()=>remove(i)}><Icon name="close" /></button></li>)}</ul>}</div>
      {error&&<Problem className="design-alert" text={error}/>}
      <p className="dr-hint">A design fee, if any, applies only after you confirm it.</p>
      <div className="dr-actions"><a className="dr-btn" href={`/products/${productId}`} onClick={e=>{if(!(requirements||files.length))return;e.preventDefault();const href=e.currentTarget.href;void confirmDialog("Discard this unsubmitted request?").then(ok=>{if(ok)window.location.assign(href);});}}>Cancel</a><button className="dr-btn dr-primary" disabled={busy||!name} type="submit">{busy?"Submitting…":"Submit request"}</button></div>
    </form>
    <aside className="dr-card dr-side"><h2>How it works</h2>
      <ol className="dr-steps"><li><b>Submit your request</b><span>Tell us your idea and leave your phone or Zalo number.</span></li><li><b>We contact you</b><span>Our staff discuss the details with you by phone or Zalo.</span></li><li><b>Get your final design</b><span>Once agreed, the final design appears in My designs.</span></li><li><b>Order when ready</b><span>A Complex design has a separate fee you accept first. It is collected only with your first production order.</span></li></ol>
      <div className="dr-note"><b>Important notes</b><ul><li>Dony can design from scratch for companies and for individual buyers, or rework artwork you already have.</li><li>Reference images stay references; they never become an approved design automatically.</li><li>Changes are discussed directly with our staff, not on this website.</li></ul></div>
    </aside></div>{sent}
  </main>;
}
