"use client";
import {useEffect,useRef,useState} from "react";
import {useDesignFiles,type ProductFiles} from "../../orders/new/design-files";
import {logoDpi,MIN_PRINT_DPI,neededWidth,sameShape,type ImageSize,type Print} from "../../../../../../packages/domain/design/print-quality.ts";

type Product=ProductFiles&{prints?:Print[];product_id:string};
type Props={designId:string;busy:boolean;error:string;onClose:()=>void;onContinue:()=>void;onReplace:(assetId:string,file:File)=>void};

const sideName:Record<string,string>={Front:"Front",Back:"Back",LeftSleeve:"Left sleeve",RightSleeve:"Right sleeve"};
const load=(url:string)=>new Promise<HTMLImageElement>((ok,fail)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=fail;i.src=url;});
const sizeOf=async(url:string):Promise<ImageSize>=>{const i=await load(url);return {width:i.naturalWidth,height:i.naturalHeight};};

// Owner decision 2026-12-22: the files are confirmed on "Save & order"; a logo too small for its print size stops here.
export function OrderCheck(props:Props){
  const [product,setProduct]=useState<Product|null>(null),[failed,setFailed]=useState(false),dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{dialog.current?.showModal();},[]);
  useEffect(()=>{fetch(`/api/orders/new?design_id=${props.designId}`,{cache:"no-store"}).then(async r=>{if(!r.ok)throw Error();setProduct((await r.json()).design);}).catch(()=>setFailed(true));},[props.designId]);
  return <dialog ref={dialog} className="file-check" onCancel={e=>{e.preventDefault();props.onClose();}} aria-labelledby="file-check-title">
    <header><h2 id="file-check-title">Check your files before ordering</h2><button type="button" className="order-link" onClick={props.onClose}>Close</button></header>
    {product?<Files product={product} {...props}/>:<p role={failed?"alert":"status"}>{failed?"The design files could not be loaded. Close this window and try again.":"Loading your design files…"}</p>}
  </dialog>;
}

function Files({product,busy,error,onContinue,onReplace}:Props&{product:Product}){
  const design=useDesignFiles(product),prints=product.prints??[],files=design.files.logos;
  const [sizes,setSizes]=useState<Record<string,ImageSize>>({}),[failure,setFailure]=useState("");
  const urls=files.map(l=>l.url).join(" ");
  useEffect(()=>{for(const url of urls.split(" ").filter(Boolean))sizeOf(url).then(size=>setSizes(m=>({...m,[url]:size}))).catch(()=>setFailure("A logo file could not be opened. Upload it again."));},[urls]);
  const logos=files.map(file=>{
    const own=prints.filter(p=>p.asset_id===file.id),size=sizes[file.url];
    // Dony's own artwork is not the Customer's to fix.
    const mine=file.url.startsWith("/api/designs/images/")&&own.length>0,dpi=size&&own.length?logoDpi(size,own):null;
    return {id:file.id!,url:file.url,size,own,mine,dpi,needed:size&&own.length?neededWidth(size,own):0,state:!mine?"ok":dpi===null?"wait":dpi<MIN_PRINT_DPI?"bad":"ok"};
  });
  const bad=logos.some(l=>l.state==="bad"),ready=!design.creating&&!design.error&&logos.every(l=>l.state==="ok");
  // The new file takes the old one's place and size on the design, so it must have the same shape.
  async function swap(id:string,url:string,file?:File){
    if(!file)return;setFailure("");
    const next=URL.createObjectURL(file);
    try{if(sameShape(sizes[url],await sizeOf(next)))onReplace(id,file);else setFailure("The new logo must have the same shape as the one in your design.");}
    catch{setFailure("A logo file could not be opened. Upload it again.");}
    finally{URL.revokeObjectURL(next);}
  }
  return <>
    <h3>Garment</h3>
    <ul className="file-check-views">{([["Front",design.files.front?.url],["Back",design.files.back?.url]] as const).map(([name,url])=><li key={name}>{url?<img src={url} alt={name}/>:<span className="file-check-empty">…</span>}<span>{name}</span></li>)}</ul>
    <h3>Logo files</h3>
    {!logos.length&&<p className="order-muted">This design has no logo file.</p>}
    <ul className="file-check-logos">{logos.map(l=><li key={l.id} data-state={l.state}>
      <img src={l.url} alt=""/>
      <div><p>{[...new Set(l.own.map(p=>p.side))].map(side=><b key={side}>{sideName[side]??side}</b>)}</p>
        {l.size&&<small>{`${l.size.width} × ${l.size.height} px`}{l.dpi!==null&&` · ${l.dpi} dpi`}</small>}
        {l.state==="bad"&&<small className="field-error"><span>This image is too small for its print size. Pixels needed across:</span> <span>{l.needed}</span></small>}</div>
      {l.state==="ok"&&<em>Passed</em>}
      {l.mine&&l.size&&<label className="design-replace">Upload another file<input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={e=>{void swap(l.id,l.url,e.target.files?.[0]);e.target.value="";}}/></label>}
    </li>)}</ul>
    {busy&&<p role="status">Saving your design…</p>}
    {(design.error||failure||error)&&<p role="alert" className="order-quote-error">{design.error||failure||error}</p>}
    <footer>{bad&&<span className="field-error">A logo file does not meet the print standard yet.</span>}
      <button type="button" className="order-primary" disabled={!ready||busy} onClick={onContinue}>Continue to order</button></footer>
  </>;
}
