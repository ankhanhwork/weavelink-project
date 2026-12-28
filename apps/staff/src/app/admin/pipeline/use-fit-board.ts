import {useEffect,type RefObject} from "react";

// The board fills the screen below the toolbar and the legend, so each column scrolls by itself.
export function useFitBoard(ref:RefObject<HTMLDivElement|null>){
  useEffect(()=>{
    const fit=()=>{const b=ref.current;if(!b)return;let below=0;for(let e=b.nextElementSibling as HTMLElement|null;e;e=e.nextElementSibling as HTMLElement|null)below+=e.offsetHeight+16;b.style.height=`${Math.max(416,window.innerHeight-b.getBoundingClientRect().top-below-12)}px`;
      // Trim what is still left over so the page itself never scrolls; only the columns do.
      const extra=document.documentElement.scrollHeight-window.innerHeight;if(extra>0)b.style.height=`${Math.max(416,b.offsetHeight-extra)}px`;};
    fit();window.addEventListener("resize",fit);const t=window.setTimeout(fit,400);return()=>{window.removeEventListener("resize",fit);window.clearTimeout(t);};
  });
}
