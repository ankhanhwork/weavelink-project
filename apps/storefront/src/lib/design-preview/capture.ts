// Owner decision 2026-12-19: an order keeps still images of the designed garment, front and back, taken from the same
// deterministic mockup the Customer sees. The 3D spin is not captured.
// Owner decision 2026-12-22: a design printed on a sleeve also keeps a left and a right sleeve image from the 3D model.
import type {Configuration,Placement} from "../../../../../packages/domain/design/model";
import {spinFor} from "../spin-sets";
import {previewTrimColours,type PhotoSet} from "../../../../../packages/domain/design/calibration";
import {decodeArtwork,printLookUrl,darkGarment,loadTemplates,renderPolo} from "./render.js";

export type CaptureInput={colour:string;method:string|null;configuration:Configuration;photos:PhotoSet;surface:{front?:{w:number;h:number};back?:{w:number;h:number}};artworks:{id:string;url:string}[];sleeves?:Placement[]};
export async function captureGarment({colour,method,configuration,photos,surface,artworks,sleeves=[]}:CaptureInput):Promise<Blob[]>{
  const one=(x?:PhotoSet["front"])=>x?{url:`/api/catalog/images/${x.asset_id}`,frame:x.frame}:undefined,set={front:one(photos.front),back:one(photos.back)};
  const images=new Map<string,ImageBitmap>();
  try{
    for(const a of artworks){
      const mm=Math.max(5,Math.round(([...configuration.placements,...sleeves].find(p=>p.asset_id===a.id)?.width_mm??100)/5)*5);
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
    const spin=sleeves.length?spinFor("polo",colour):null;
    if(spin){
      // three.js is loaded only for a design that prints on a sleeve.
      const {sleeveBackground}=await import("../../app/designs/new/model-view");
      // Order: left sleeve, right sleeve. The artwork file is laid flat on the model, as in the sleeve editor.
      for(const side of ["LeftSleeve","RightSleeve"] as const){
        const back=await sleeveBackground(spin,side,previewTrimColours(configuration.trims)),garment=new Image(),scale=2.5;
        garment.src=back.url;await garment.decode();
        const canvas=document.createElement("canvas");canvas.width=back.width*scale;canvas.height=back.height*scale;
        const x=canvas.getContext("2d")!;x.scale(scale,scale);x.drawImage(garment,0,0,back.width,back.height);x.translate(-back.x,-back.y);
        for(const p of sleeves.filter(p=>p.side===side)){
          x.save();x.translate(p.x_mm+p.width_mm/2,p.y_mm+p.height_mm/2);x.rotate((p.rotation_deg??0)*Math.PI/180);
          x.drawImage(images.get(p.asset_id)!,-p.width_mm/2,-p.height_mm/2,p.width_mm,p.height_mm);x.restore();
        }
        blobs.push(await new Promise<Blob>((ok,fail)=>canvas.toBlob(b=>b?ok(b):fail(new Error("Garment rendering failed.")),"image/png")));
      }
    }
    return blobs;
  }finally{images.forEach(i=>i.close());}
}
