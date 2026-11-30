"use client";
import {useEffect,useState} from "react";
type Notice={notification_id:string;title:string;body:string;email_delivery_state:string;can_open:boolean;created_at:string;read_at:string|null};
export function NotificationPanel({back,portal,inline=false,id,onClose}:{back?:string;portal:"Customer"|"Staff";inline?:boolean;id?:string;onClose?:()=>void}){
  const [items,setItems]=useState<Notice[]>([]),[unread,setUnread]=useState(false),[count,setCount]=useState(0),[total,setTotal]=useState(0),[page,setPage]=useState(1),[busy,setBusy]=useState(true),[pending,setPending]=useState<string|null>(null),[error,setError]=useState(""),[attempt,setAttempt]=useState(0);
  useEffect(()=>{const c=new AbortController();setBusy(true);setError("");fetch(`/api/notifications?${new URLSearchParams({page:String(page),...(unread?{unread:"1"}:{})})}`,{signal:c.signal,cache:"no-store"}).then(async r=>{const b=await r.json();if(!r.ok)throw new Error(`${b.error.code}: ${b.error.message} · ${b.error.request_id}`);setItems(b.notifications);setCount(b.unread);setTotal(b.total);}).catch(e=>{if(!c.signal.aborted)setError(e.message);}).finally(()=>{if(!c.signal.aborted)setBusy(false);});return()=>c.abort();},[page,unread,attempt]);
  async function mark(target:string){if(pending)return;setPending(target);setError("");try{const r=await fetch("/api/notifications",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(target==="all"?{all:true}:{notification_id:target})}),b=await r.json();if(!r.ok)throw new Error(`${b.error.code}: ${b.error.message} · ${b.error.request_id}`);setAttempt(n=>n+1);}catch(e){setError(e instanceof Error?e.message:"Mark-read failed.");}finally{setPending(null);}}
  useEffect(()=>{if(!inline)return;function closeOnEscape(event:KeyboardEvent){if(event.key==="Escape")onClose?.();}window.addEventListener("keydown",closeOnEscape);return()=>window.removeEventListener("keydown",closeOnEscape);},[inline,onClose]);
  const titleId=inline?`${id}-title`:"notification-title",pages=Math.max(1,Math.ceil(total/20));
  const close=<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>;
  const panel=<section className="notification-panel" aria-labelledby={titleId}>
    <header><h1 id={titleId}>Notifications{count>0&&<span className="notification-count" aria-live="polite">{count>99?"99+":count}<span className="visually-hidden"> unread</span></span>}</h1>
      {inline?<button type="button" className="notification-close" aria-label="Close notifications" onClick={onClose}>{close}</button>:<a className="notification-close" aria-label="Close notifications" href={back??"/"}>{close}</a>}</header>
    <div className="notification-bar"><nav aria-label="Notification filter"><button aria-pressed={!unread} onClick={()=>{setUnread(false);setPage(1);}}>All</button><button aria-pressed={unread} onClick={()=>{setUnread(true);setPage(1);}}>Unread</button></nav>
      {count>0&&<button type="button" className="notification-link" disabled={pending!==null} onClick={()=>mark("all")}>{pending==="all"?"Saving…":"Mark all read"}</button>}</div>
    {error?<div role="alert" className="notification-error"><p>{error}</p><button onClick={()=>setAttempt(n=>n+1)}>Retry</button><a href={`${portal==="Customer"?"/login":"/staff/login"}?return_to=${encodeURIComponent(window.location.pathname+window.location.search)}`}>Sign in again</a></div>
    :busy?<p role="status" className="notification-empty">Loading notifications…</p>
    :<>{items.length?<ul className="notification-list">{items.map(n=><li key={n.notification_id} className={n.read_at?"":"notification-unread"}>
        <i className="notification-dot" aria-hidden="true"/>
        <div><h2>{n.title}{!n.read_at&&<span className="visually-hidden"> (unread)</span>}</h2><p>{n.body}</p>
          <small><time dateTime={n.created_at}>{new Date(n.created_at).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",dateStyle:"short",timeStyle:"short"})}</time> · Email: {n.email_delivery_state}</small></div>
        <span className="notification-actions">{portal==="Staff"&&n.can_open&&<a href={`/api/notifications/${n.notification_id}/open`}>Open</a>}{!n.read_at&&<button type="button" className="notification-link" disabled={pending!==null} onClick={()=>mark(n.notification_id)}>{pending===n.notification_id?"Saving…":"Mark read"}</button>}</span>
      </li>)}</ul>:<p className="notification-empty">You are all caught up.</p>}
      {pages>1&&<nav className="notification-pager" aria-label="Notification pages"><button aria-label="Previous page" disabled={page===1} onClick={()=>setPage(n=>n-1)}>‹</button><span>Page {page} of {pages}</span><button aria-label="Next page" disabled={page>=pages} onClick={()=>setPage(n=>n+1)}>›</button></nav>}</>}
  </section>;
  return inline?<div className="notification-popover" id={id} role="region" aria-label="Notifications">{panel}</div>:<main className="notification-page">{panel}</main>;
}
