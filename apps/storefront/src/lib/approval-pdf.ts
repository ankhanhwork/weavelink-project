"use client";
import {PDFDocument} from "pdf-lib";
import type {Configuration} from "../../../../packages/domain/design/model";
import {previewTrimColours,type PhotoSet} from "../../../../packages/domain/design/calibration";
import {flatAlignment} from "./design-preview/flat-alignment";
import {loadSpin,nearestFrame,paint} from "../app/designs/new/spin-view";
import {loadModelSpec,renderModel} from "../app/designs/new/model-view";

// Item 3 (owner request 2026-12-21): a one-page A4 approval sheet with the four 2D views used in Mockups (front, back,
// left side, right side), the artwork and text used, where and how big each is printed, part colours and print method.
// The page is drawn on a canvas (so Vietnamese text needs no embedded font) and placed in the PDF as one image.
type Surface={front?:{w:number;h:number};back?:{w:number;h:number};sleeve?:{w:number;h:number}};
type Art={id:string;url:string;name:string;text?:{content:string}};
const where:Record<string,string>={Front:"Front",Back:"Back",LeftSleeve:"Left sleeve",RightSleeve:"Right sleeve"};
export async function approvalPage({spin,material,configuration,artworks,product,method,surface,photos,design}:{spin:string;material:string;configuration:Configuration;artworks:Art[];product:string;method:string;surface:Surface;photos?:PhotoSet;design:string}){
  const spec=await loadModelSpec(spin),data=spec?null:await loadSpin(spin);
  const placed=await Promise.all(configuration.placements.map(async p=>{const a=artworks.find(x=>x.id===p.asset_id);if(!a)throw new Error("Artwork is unavailable. Reopen the design and try again.");
    const image=await createImageBitmap(await (await fetch(a.url)).blob());return {p,a,image};}));
  const assets=placed.map(({p,image})=>({image,x:p.x_mm,y:p.y_mm,w:p.width_mm,h:p.height_mm,side:p.side.toLowerCase(),rot:p.rotation_deg}));
  const trims=previewTrimColours(configuration.trims);
  const alignment=flatAlignment(photos);
  // Same angles and names as the Mockups thumbnails.
  // A style with a 3D model is drawn from the model (same views as its 360° view), the others from the photos.
  const size=data?.size??720,views=[];
  for(const [deg,name] of [[0,"Front"],[180,"Back"],[270,"Left side"],[90,"Right side"]] as const){
    const c=document.createElement("canvas");c.width=c.height=size;
    if(spec)await renderModel(c,spec,deg,{colour:spin,material,assets,surface,trims,alignment});else if(data)paint(c,data,nearestFrame(data,deg),{colour:spin,material,assets,surface,trims});
    views.push({c,name});}
  // A4 at 150 dpi; page 1 shows the views and garment, page 2 the artwork list.
  const W=1240,H=1754,M=70,pages=[0,1].map(()=>{const c=document.createElement("canvas");c.width=W;c.height=H;return c;});
  let x=pages[0].getContext("2d")!;
  const font=(size:number,weight=400)=>{x.font=`${weight} ${size}px system-ui, "Segoe UI", Arial, sans-serif`;};
  const header=(n:number)=>{x.fillStyle="#fff";x.fillRect(0,0,W,H);x.fillStyle="#13294b";font(40,700);x.fillText("Design approval sheet",M,M+30);
    font(22);x.fillStyle="#44526a";x.fillText(`${product} · ${design} · ${new Date().toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})} · page ${n} of 2`,M,M+68);};
  header(1);
  // The shirt spans about 11–89% of each photo across and 4–96% down: the empty edges are cropped.
  const V=(W-2*M-30)/2,sx=size*.11,sw=size*.78,sy=size*.04,sh=size*.92,VH=V*sh/sw,vy=M+100;
  views.forEach((v,i)=>{const vx=M+(i%2)*(V+30),y=vy+Math.floor(i/2)*(VH+46);
    x.drawImage(v.c,sx,sy,sw,sh,vx,y,V,VH);font(22,600);x.fillStyle="#13294b";x.fillText(v.name,vx,y+VH+30);});
  let y=vy+2*(VH+46)+24;
  font(22,600);x.fillStyle="#13294b";x.fillText("Garment",M,y);font(21);x.fillStyle="#222";
  const parts=[`Fabric: ${configuration.material}`,`Body: ${configuration.color}`,`Collar: ${configuration.trims?.collar??configuration.color}`,`Sleeve cuffs: ${configuration.trims?.cuffs??configuration.color}`,`Print method: ${method}`];
  parts.forEach((t,i)=>x.fillText(t,M+(i%3)*370,y+34+Math.floor(i/3)*30));
  x=pages[1].getContext("2d")!;header(2);y=M+130;font(22,600);x.fillStyle="#13294b";x.fillText(`Artwork and text (${placed.length})`,M,y);
  const cols=[M,M+90,M+450,M+620,M+820,M+1000],head=["","Artwork","Where","X · Y (mm)","Print size (mm)","Turn · dpi"];
  y+=14;font(18,600);x.fillStyle="#44526a";head.forEach((h,i)=>x.fillText(h,cols[i],y+20));y+=30;
  for(const {p,a,image} of placed){
    x.strokeStyle="#dde3ea";x.beginPath();x.moveTo(M,y);x.lineTo(W-M,y);x.stroke();
    const k=Math.min(70/image.width,70/image.height);x.fillStyle="#eef1f5";x.fillRect(cols[0],y+8,70,70);x.drawImage(image,cols[0]+(70-image.width*k)/2,y+8+(70-image.height*k)/2,image.width*k,image.height*k);
    font(19);x.fillStyle="#222";const label=a.text?`Text: “${a.text.content.trim().split("\n")[0].slice(0,34)}”`:a.name.slice(0,36);
    x.fillText(label,cols[1],y+48);x.fillText(where[p.side]??p.side,cols[2],y+48);x.fillText(`${Math.round(p.x_mm)} · ${Math.round(p.y_mm)}`,cols[3],y+48);
    x.fillText(`${Math.round(p.width_mm)} × ${Math.round(p.height_mm)}`,cols[4],y+48);
    const dpi=a.text?null:Math.round(image.width/(p.width_mm/25.4));x.fillText(`${Math.round(p.rotation_deg??0)}° · ${dpi===null?"text":dpi+" dpi"}`,cols[5],y+48);
    if(dpi!==null&&dpi<150){x.fillStyle="#b42318";font(16);x.fillText("Low resolution",cols[5],y+72);}
    y+=86;image.close();
  }
  font(16);x.fillStyle="#6b7686";
  x.fillText("X · Y: from the top-left corner of the print area. Appearance only: colours, fabric and print look may differ from the made garment.",M,H-M-26);
  x.fillText("Pilot: sleeve print areas and collar/cuff colours are pending Dony's production confirmation.",M,H-M);
  return pages;
}
export async function downloadApprovalPdf(o:Parameters<typeof approvalPage>[0]){
  const pdf=await PDFDocument.create();
  for(const page of await approvalPage(o)){const jpg=await pdf.embedJpg(page.toDataURL("image/jpeg",.92));pdf.addPage([595.28,841.89]).drawImage(jpg,{x:0,y:0,width:595.28,height:841.89});}
  pdf.setTitle(`Design approval · ${o.product}`);pdf.setCreator("WeaveLink");
  const url=URL.createObjectURL(new Blob([await pdf.save() as BlobPart],{type:"application/pdf"})),link=document.createElement("a");
  link.href=url;link.download=`design-approval-${o.design.replace(/\W+/g,"-").toLowerCase()}.pdf`;link.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
