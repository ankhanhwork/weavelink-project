// Owner decision 2026-12-19: an order keeps still images of the designed garment, front and back, taken from the same
// deterministic mockup the Customer sees. The 3D spin is not captured.
import type {Configuration} from "../../../../../packages/domain/design/model";
import {previewTrimColours,type PhotoSet} from "../../../../../packages/domain/design/calibration";
import {decodeArtwork,printLookUrl,darkGarment,loadTemplates,renderPolo} from "./render.js";

export type CaptureInput={colour:string;method:string|null;configuration:Configuration;photos:PhotoSet;surface:{front?:{w:number;h:number};back?:{w:number;h:number}};artworks:{id:string;url:string}[]};
export async function captureGarment({colour,method,configuration,photos,surface,artworks}:CaptureInput):Promise<Blob[]>{
  const one=(x?:PhotoSet["front"])=>x?{url:`/api/catalog/images/${x.asset_id}`,frame:x.frame}:undefined,set={front:one(photos.front),back:one(photos.back)};
  const images=new Map<string,ImageBitmap>();
  try{
    for(const a of artworks){
      const mm=Math.max(5,Math.round((configuration.placements.find(p=>p.asset_id===a.id)?.width_mm??100)/5)*5);
      const look=method?await printLookUrl(a.url,method,configuration.artwork_gradient===true,mm,configuration.artwork_colors,darkGarment(colour)):a.url;
      const response=await fetch(look,{cache:"no-store"});if(!response.ok)throw new Error("Artwork is unavailable.");
      images.set(a.id,await decodeArtwork(await response.blob()));
    }
    await loadTemplates(false,set);
    const draft={colour,method,material:configuration.material,gradient:configuration.artwork_gradient===true,photos:set,surface,trims:previewTrimColours(configuration.trims),assets:configuration.placements.map(p=>({image:images.get(p.asset_id)!,x:p.x_mm,y:p.y_mm,w:p.width_mm,h:p.height_mm,side:p.side.toLowerCase()}))};
    const blobs:Blob[]=[];
    // View 0 is the front of the garment, view 4 the back.
    for(const view of [0,4]){
      const canvas=document.createElement("canvas");canvas.width=1024;canvas.height=1024;renderPolo(canvas,draft,view);
      blobs.push(await new Promise<Blob>((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(new Error("Garment rendering failed.")),"image/png")));
    }
    return blobs;
  }finally{images.forEach(i=>i.close());}
}
