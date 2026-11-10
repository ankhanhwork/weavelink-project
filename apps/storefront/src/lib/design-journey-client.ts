import {uuid} from '../../../../packages/domain/design/model.ts';
const key='weavelinkDesignJourney';
type Pointer={actor:string;product:string;id:string;accepted:boolean;design?:string};
export function currentDesignJourney(productId:string){
 const p=window.history.state?.[key] as Pointer|undefined;
 return p?.accepted&&p.product===productId?p.id:null;
}
export function currentCheckoutJourney(productId:string,designId:string){
 const p=window.history.state?.weavelinkCheckoutJourney as Pointer|undefined;
 return p?.accepted&&p.product===productId&&p.design===designId?p.id:null;
}
export function trackDesignJourney(productId:string,designId?:string,checkout=false){
 const key=checkout?'weavelinkCheckoutJourney':'weavelinkDesignJourney';
  let active=true,controller:AbortController|null=null;
  const clear=()=>{controller?.abort();const state={...history.state};delete state[key];const url=new URL(location.href);url.searchParams.delete('journey_id');url.searchParams.delete('product_entry_id');history.replaceState(state,'',url);};
  const run=async()=>{
   if(!active||document.visibilityState!=='visible')return;
   controller?.abort();const abort=new AbortController();controller=abort;
   const current=()=>active&&!abort.signal.aborted;
   try{
    const session=await fetch('/api/auth/session',{cache:'no-store',signal:abort.signal});
    if(!current())return;if(!session.ok){if([401,403].includes(session.status))clear();return;}
    const user=await session.json();if(!current())return;if(user.capability!=='Customer'){clear();return;}
    const q=new URLSearchParams(location.search),old=history.state?.[key] as Pointer|undefined;
    const reference=q.get('journey_id');if(reference&&!uuid.test(reference))return;
    const pointer=old&&old.actor===user.user_id&&old.product===productId&&(!checkout||old.design===designId)?old:{actor:user.user_id,product:productId,id:reference??crypto.randomUUID(),accepted:false,...(checkout?{design:designId}:{})};
    history.replaceState({...history.state,[key]:pointer},'');
    const resume=!checkout&&designId?`/api/analytics/journey?design_id=${encodeURIComponent(designId)}`:reference?`/api/analytics/journey?journey_id=${encodeURIComponent(reference)}`:null;
    const response=await fetch(resume??'/api/analytics/journey',{
     cache:'no-store',signal:abort.signal,...(!resume?{method:'POST',headers:{'Content-Type':'application/json','X-WeaveLink-Customer':user.user_id},body:JSON.stringify({journey_id:pointer.id,product_id:productId,template:checkout?'existing_design_checkout':'self_design',...(checkout?{origin_design_id:designId}:q.get('product_entry_id')?{product_entry_id:q.get('product_entry_id')}:{})})}:{})});
    if(!current())return;
    if(!response.ok){if([401,403].includes(response.status))clear();return;}
    const result=await response.json();if(!current()||result.product_id!==productId||(!checkout&&result.template!=='self_design'))return;
    if(checkout){
     const entered=await fetch('/api/analytics/checkout',{method:'POST',cache:'no-store',signal:abort.signal,headers:{'Content-Type':'application/json','X-WeaveLink-Customer':user.user_id},body:JSON.stringify({journey_id:result.journey_id,design_id:designId})});
     if(!current())return;if(!entered.ok){if([401,403].includes(entered.status))clear();return;}
    }
    const url=new URL(location.href);url.searchParams.set('journey_id',result.journey_id);
    history.replaceState({...history.state,[key]:{...pointer,id:result.journey_id,accepted:true}},'',url);
   }catch{/* Analytics failure never blocks editing or saving. */}
  };
  const refresh=()=>{void run();};const visibility=()=>{if(document.visibilityState==='hidden')controller?.abort();else refresh();};
  let channel:BroadcastChannel|null=null;try{channel=new BroadcastChannel('weavelink-session');channel.onmessage=clear;}catch{}
  window.addEventListener('weavelink-session-changed',clear);window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',visibility);void run();
  return()=>{active=false;controller?.abort();channel?.close();window.removeEventListener('weavelink-session-changed',clear);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',visibility);};
}
