'use client';
import {useEffect,useState} from 'react';
import {useVariant} from './variant-view';
export function DesignEntryLink({href,productId,trackingEnabled,lang}:{lang:"en"|"vi";href:string;productId:string;trackingEnabled:boolean}){
 const [target,setTarget]=useState(href),variant=useVariant();
 useEffect(()=>{
  const update=()=>{
   const pointer=window.history.state?.weavelinkProductEntry,url=new URL(href,window.location.origin);
   if(trackingEnabled&&pointer?.product===productId&&typeof pointer.id==='string')url.searchParams.set('product_entry_id',pointer.id);
   if(variant){url.searchParams.set('material',variant.material);url.searchParams.set('color',variant.color);}
   setTarget(url.pathname+url.search);
  };
  update();window.addEventListener('weavelink-product-entry',update);
  return()=>window.removeEventListener('weavelink-product-entry',update);
 },[href,productId,trackingEnabled,variant]);
 return <a className="design-link-button" href={target}>{lang==="vi"?'Tùy chỉnh sản phẩm này':'Customize this product'}</a>;
}
