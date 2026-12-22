import {removeSolidBackground,segmentationLayout,alignCutout,plainBackground,maskZones,cutOut} from "../../../../../../packages/domain/design/background";
export const encode=(surface:HTMLCanvasElement)=>new Promise<Blob>((resolve,reject)=>surface.toBlob(b=>b?resolve(b):reject(new Error("PNG encoding failed")),"image/png"));
export function canvas(width:number,height:number){const surface=document.createElement("canvas");surface.width=width;surface.height=height;const context=surface.getContext("2d",{willReadFrequently:true});if(!context)throw new Error("Canvas is unavailable.");return {surface,context};}
export const copy=(from:HTMLCanvasElement)=>{const c=canvas(from.width,from.height);c.context.drawImage(from,0,0);return c.surface;};
/** What a restore brush brings back: the artwork without the plain colour around it, so no white patch returns. */
export function restorable(from:HTMLCanvasElement){
  const {width,height}=from,out=canvas(width,height),data=from.getContext("2d")!.getImageData(0,0,width,height);
  if(!plainBackground(data.data,width,height))return from;
  data.data.set(removeSolidBackground(data.data,width,height));out.context.putImageData(data,0,0);return out.surface;
}
/** Loads an artwork at full size. */
export async function loadArtwork(url:string,signal?:AbortSignal){
  const response=await fetch(url,{cache:"no-store",signal});if(!response.ok)throw new Error("Artwork is unavailable. Sign in and reopen it.");
  const blob=await response.blob();if(blob.size>10485760)throw new Error("Artwork exceeds 10 MiB.");
  const image=await createImageBitmap(blob);
  try{
    if(image.width*image.height>16000000)throw new Error("Artwork exceeds 16 million pixels.");
    const loaded=canvas(image.width,image.height);loaded.context.drawImage(image,0,0);return loaded.surface;
  }finally{image.close();}
}
/** The first picture's size when the two have different shapes (the second was cropped), otherwise null. */
export async function keepShape(first:string,second:string){
  const [a,b]=await Promise.all([loadArtwork(first),loadArtwork(second)]);
  return sameShape(a,b)?null:{width:a.width,height:a.height};
}
const sameShape=(a:HTMLCanvasElement,b:HTMLCanvasElement)=>Math.abs(a.width/a.height/(b.width/b.height)-1)<.01;
/** Background removal starts again from the first upload, unless the artwork was cropped since: then its own pixels are the start. */
export async function loadStart(url:string,original:string|undefined,signal:AbortSignal){
  const now=await loadArtwork(url,signal),first=original?await loadArtwork(original,signal).catch(()=>null):null;
  return first&&sameShape(first,now)?first:now;
}
async function askAi(source:HTMLCanvasElement,task:"cutout"|"redraw",signal:AbortSignal,ask:{keep?:string;marks?:HTMLCanvasElement|null}={}){
  const layout=segmentationLayout(source.width,source.height),padded=canvas(layout.width,layout.height),box=[layout.left,layout.top,layout.innerWidth,layout.innerHeight] as const;
  padded.context.drawImage(source,...box);const sent=padded.context.getImageData(0,0,layout.width,layout.height).data;
  if(ask.marks){
    // The painted part is tinted on the copy only; the reply is used for its transparency, never its colours.
    padded.context.globalCompositeOperation="source-atop";padded.context.globalAlpha=.5;padded.context.drawImage(ask.marks,...box);
  }
  const prepared=await encode(padded.surface);
  if(prepared.size>4194304)throw new Error("This artwork is too detailed to send. Use a smaller image.");
  const response=await fetch("/api/designs/segment",{method:"POST",headers:{"Content-Type":"image/png","X-Design-Task":task,...(ask.keep?{"X-Design-Keep":encodeURIComponent(ask.keep)}:{}),...(ask.marks?{"X-Design-Marked":"1"}:{})},body:prepared,cache:"no-store",signal});
  if(!response.ok){const body=await response.json().catch(()=>null);throw new Error(body?.error?.message??"The AI edit failed. Your draft is unchanged.");}
  const picture=await createImageBitmap(await response.blob()),reply=canvas(layout.width,layout.height);
  try{reply.context.drawImage(picture,0,0,layout.width,layout.height);}finally{picture.close();}
  return {reply,layout,box,sent,tinted:ask.marks?padded.context.getImageData(0,0,layout.width,layout.height).data:undefined};
}
/** Redraws a logo; the reply is cropped back to the artwork's own shape. */
export async function redrawArtwork(source:HTMLCanvasElement,signal:AbortSignal){
  const {reply,layout,box}=await askAi(source,"redraw",signal),out=canvas(layout.innerWidth,layout.innerHeight);
  out.context.drawImage(reply.surface,...box,0,0,layout.innerWidth,layout.innerHeight);return out.surface;
}
/** Cuts out the subject, or the described or painted part. The reply only says which part to keep: it is matched to where that part really is, and every pixel comes from the original. */
export async function cutArtwork(source:HTMLCanvasElement,signal:AbortSignal,ask:{keep?:string;marks?:HTMLCanvasElement|null}={}){
  const {reply,layout,box,sent,tinted}=await askAi(source,"cutout",signal,ask),{width,height}=layout;
  let near:[number,number]|undefined;
  if(ask.marks){
    const layer=canvas(width,height);layer.context.drawImage(ask.marks,...box);const d=layer.context.getImageData(0,0,width,height).data;let x=0,y=0,n=0;
    for(let i=3;i<d.length;i+=4)if(d[i]>127){const at=i>>2;x+=at%width;y+=Math.floor(at/width);n++;}
    if(n)near=[x/n,y/n];
  }
  const pixels=source.getContext("2d")!.getImageData(0,0,source.width,source.height),back=plainBackground(pixels.data,source.width,source.height);
  const fit=alignCutout(sent,reply.context.getImageData(0,0,width,height).data,width,height,{tinted,near,back});
  if(!fit||fit.error>70)throw new Error("AI could not find that part in your image. Describe it differently, paint over it, or use Crop & erase.");
  const placed=canvas(width,height);placed.context.setTransform(fit.sx,0,0,fit.sy,fit.tx,fit.ty);placed.context.drawImage(reply.surface,0,0);
  const zones=canvas(width,height),image=zones.context.createImageData(width,height);
  image.data.set(maskZones(placed.context.getImageData(0,0,width,height).data,width,height,Math.round(Math.max(width,height)/50)));zones.context.putImageData(image,0,0);
  const scaled=canvas(source.width,source.height);scaled.context.drawImage(zones.surface,...box,0,0,source.width,source.height);
  const out=canvas(source.width,source.height);
  pixels.data.set(cutOut(pixels.data,scaled.context.getImageData(0,0,source.width,source.height).data,source.width,back));
  out.context.putImageData(pixels,0,0);return out.surface;
}
