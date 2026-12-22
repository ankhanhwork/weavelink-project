type Pointer={actor:string;product:string;id:string};
const key='weavelinkProductEntry';

/** History identifies one rendered navigation; transient failures must not create a new entry. */
export function trackProductEntry(productId:string){
 let controller:AbortController|null=null,disposed=false;
 const clear=()=>{
  controller?.abort();
  const state={...window.history.state};delete state[key];window.history.replaceState(state,'');
  window.dispatchEvent(new Event('weavelink-product-entry'));
 };
 const collect=async()=>{
  if(disposed||document.visibilityState!=='visible')return;
  controller?.abort();const abort=new AbortController();controller=abort;
  const current=()=>!disposed&&!abort.signal.aborted&&controller===abort;
  try{
   const session=await fetch('/api/auth/session?optional=1',{cache:'no-store',signal:abort.signal});
   if(!current())return;
   if(session.status===204){clear();return;}
   if(!session.ok){if([401,403].includes(session.status))clear();return;}
   const user=await session.json();if(!current())return;
   if(user.capability!=='Customer'||typeof user.user_id!=='string'){clear();return;}
   const previous=window.history.state?.[key] as Pointer|undefined;
   const pointer=previous&&previous.actor===user.user_id&&previous.product===productId?previous:{actor:user.user_id,product:productId,id:crypto.randomUUID()};
   window.history.replaceState({...window.history.state,[key]:pointer},'');
   window.dispatchEvent(new Event('weavelink-product-entry'));
   const response=await fetch('/api/analytics/product-entry',{method:'POST',cache:'no-store',signal:abort.signal,headers:{'Content-Type':'application/json','X-WeaveLink-Customer':user.user_id},body:JSON.stringify({product_entry_id:pointer.id,product_id:productId})});
   if(current()&&[401,403,409].includes(response.status))clear();
  }catch{/* No buffered guest events or automatic retry; shopping remains usable. */}
 };
 const refresh=()=>{void collect();};
 const visibility=()=>{if(document.visibilityState==='hidden')controller?.abort();else refresh();};
 let channel:BroadcastChannel|null=null;
 try{if(typeof BroadcastChannel!=='undefined')channel=new BroadcastChannel('weavelink-session');}catch{/* Every request still reauthorizes. */}
 if(channel)channel.onmessage=clear;
 window.addEventListener('weavelink-session-changed',clear);window.addEventListener('pageshow',refresh);window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',visibility);
 void collect();
 return()=>{disposed=true;controller?.abort();channel?.close();window.removeEventListener('weavelink-session-changed',clear);window.removeEventListener('pageshow',refresh);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',visibility);};
}
