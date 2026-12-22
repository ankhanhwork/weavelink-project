'use client';
import {useEffect,useState} from 'react';
/** Order entry for a returning Customer: shown only when they own an orderable saved design of this product. */
export function SavedDesignLink({productId,lang}:{productId:string;lang:"en"|"vi"}){
 const [href,setHref]=useState<string|null>(null);
 useEffect(()=>{
  const c=new AbortController();setHref(null);
  fetch(`/api/designs?product_id=${productId}`,{cache:'no-store',signal:c.signal}).then(r=>r.ok?r.json():null).then(b=>{
   const own=((b?.designs??[]) as {design_id:string;orderable:boolean}[]).filter(d=>d.orderable);
   if(own.length)setHref(own.length===1?`/orders/new?design_id=${own[0].design_id}`:`/designs?tab=saved&product_id=${productId}`);
  }).catch(()=>{/* Optional shortcut: the main actions still work without it. */});
  return()=>c.abort();
 },[productId]);
 return href?<p><a className="detail-service-link" href={href}>{lang==="vi"?'Đặt hàng theo thiết kế đã lưu':'Order your saved design'}</a></p>:null;
}
