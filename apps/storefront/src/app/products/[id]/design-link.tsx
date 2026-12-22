'use client';
import {useEffect,useState} from 'react';
export function DesignEntryLink({href,productId,trackingEnabled,lang}:{lang:"en"|"vi";href:string;productId:string;trackingEnabled:boolean}){
 const [target,setTarget]=useState(href);
 useEffect(()=>{
  const update=()=>{
   const pointer=window.history.state?.weavelinkProductEntry,url=new URL(href,window.location.origin);
   if(trackingEnabled&&pointer?.product===productId&&typeof pointer.id==='string')url.searchParams.set('product_entry_id',pointer.id);
   setTarget(url.pathname+url.search);
  };
  update();window.addEventListener('weavelink-product-entry',update);
  return()=>window.removeEventListener('weavelink-product-entry',update);
 },[href,productId,trackingEnabled]);
 return <a className="design-link-button" href={target}>{lang==="vi"?'Tùy chỉnh sản phẩm này':'Customize this product'}</a>;
}
