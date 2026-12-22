// Photographic templates are synthetic; current artwork is rendered deterministically.
import {surfacePoint} from '../../../../../packages/domain/design/geometry.js';
import {rasterPrint,inkLight,methodLook,inkPalette,methodLight,fabricFeel,dtgUnderbase} from '../../../../../packages/domain/design/print-surface.js';
import flatTrims from './polo-flat-trims.json' with {type:'json'};
export const views = [
  {name:'Front · Flat lay', side:'front', tile:0, origin:[.255,.235], u:[.49,0], v:[0,.65]},
  {name:'Front · Shaped', side:'front', tile:1, origin:[.29,.23], u:[.42,0], v:[0,.67]},
  {name:'Left angle', side:'front', tile:2, quad:[[.25,.245],[.57,.29],[.69,.91],[.31,.88]]},
  {name:'Right angle', side:'front', tile:3, quad:[[.405,.285],[.735,.245],[.685,.88],[.30,.91]]},
  {name:'Back · Flat lay', side:'back', tile:4, origin:[.29,.28], u:[.42,0], v:[0,.56]},
  {name:'Back · Shaped', side:'back', tile:5, origin:[.30,.28], u:[.40,0], v:[0,.56]},
];
// Rows span the chest to hem; the centre column follows the button placket.
views[2].surface=[
  [[.225,.245],[.30,.25],[.40,.25],[.535,.25],[.665,.255]],
  [[.245,.393],[.288375,.400],[.388375,.405],[.518375,.412],[.67,.402]],
  [[.255,.552],[.304375,.560],[.409375,.565],[.527375,.572],[.67,.56]],
  [[.26,.714],[.314375,.722],[.429375,.725],[.539375,.73],[.675,.719]],
  [[.267,.876],[.326375,.882],[.446375,.885],[.550375,.886],[.68,.877]]
];
views[3].surface=[
  [[.30,.25],[.425,.25],[.568,.25],[.645,.245],[.724,.235]],
  [[.305,.412],[.45853125,.412],[.59053125,.41],[.67053125,.40],[.71,.39]],
  [[.31,.577],[.46253125,.577],[.57453125,.572],[.65953125,.565],[.704,.555]],
  [[.305,.736],[.45753125,.736],[.55653125,.73],[.64253125,.722],[.693,.715]],
  [[.30,.892],[.44453125,.892],[.53253125,.886],[.62253125,.88],[.68,.872]]
];
views[2].occlusion=[[.395,.21],[.422,.21],[.42,.348],[.387,.348]];
views[3].occlusion=[[.547,.225],[.578,.22],[.60,.325],[.56,.329]];
export const people = [
  {name:'Man', area:{origin:[.26,.43],u:[.48,0],v:[0,.31]}, mask:[[.37,.24],[.63,.24],[.73,.27],[.88,.32],[.95,.48],[.79,.50],[.82,.77],[.20,.77],[.22,.50],[.05,.49],[.12,.34],[.28,.28]]},
  {name:'Woman', area:{origin:[.28,.43],u:[.43,0],v:[0,.29]}, mask:[[.39,.25],[.59,.25],[.74,.29],[.83,.34],[.91,.45],[.77,.49],[.78,.74],[.24,.74],[.24,.48],[.10,.46],[.18,.33],[.29,.29]]},
  {name:'Child', area:{origin:[.335,.525],u:[.33,0],v:[0,.22]}, mask:[[.39,.37],[.64,.37],[.78,.41],[.89,.45],[.94,.54],[.82,.56],[.81,.77],[.25,.77],[.27,.55],[.12,.54],[.21,.43],[.30,.40]]},
];
// S22 (P1 step 3): the calibrated photo of the chosen material, colour and side replaces the tinted synthetic flat lay.
// draft.photos = {front?:{url,frame},back?:{url,frame}}; frame places a 300×400 mm reference box on the photo.
// draft.surface = {front?:{w,h},back?:{w,h}} is the product's print area in mm (default 300×400); it keeps the box's top centre and mm scale.
const surfaceOf=(draft,side)=>draft?.surface?.[side]??{w:300,h:400};
/** Tiles that a calibrated photo can replace: 0 front, 4 back. */
export const photoTiles = {0:{name:'Front · Flat', side:'front'}, 4:{name:'Back · Flat', side:'back'}};
const photos = new Map();
/** @param {any} draft @param {number} index */
export function photoView(draft,index){
  const t=photoTiles[index],p=t&&draft?.photos?.[t.side];
  if(!p||!photos.get(p.url))return null;
  const s=surfaceOf(draft,t.side),uw=p.frame.u[0]*s.w/300,vh=p.frame.v[1]*s.h/400;
  return {...t,tile:index,url:p.url,origin:[p.frame.origin[0]+(p.frame.u[0]-uw)/2,p.frame.origin[1]],u:[uw,0],v:[0,vh]};
}
// Owner decision 2026-11-28: flat photos are real photos of each material, so they are shown as photographed;
// the simulated fabric texture is only laid over the shaped and 360° views, which share one photo per colour.
const textured=new Map();
function fabricPhoto(draft,view,size){
  const group=flatTrims.photos[view.url.split('/').pop()],trims=group&&draft?.trims;
  const key=view.url+'|'+size+'|'+(trims?.collar??'')+'|'+(trims?.cuffs??'');if(textured.has(key))return textured.get(key);
  const c=document.createElement('canvas');c.width=c.height=size;
  const x=c.getContext('2d',{willReadFrequently:!!trims});
  x.drawImage(photos.get(view.url),0,0,size,size);
  if(trims){
    const pixels=x.getImageData(0,0,size,size),data=pixels.data;
    const source=rgb(draft.colour),neutral=source.reduce((a,b)=>a+b,0)/3,unit=size/flatTrims.size;
    const mask=document.createElement('canvas');mask.width=mask.height=size;
    const mx=mask.getContext('2d',{willReadFrequently:true});
    const tint=(polygons,hex)=>{
      if(!hex||hex===draft.colour)return;
      const target=rgb(hex).map(v=>Math.min(v,236)),path=new Path2D(); // Photographed white is not pure white; the headroom keeps the folds visible.
      mx.clearRect(0,0,size,size);
      for(const polygon of polygons){
        polygon.forEach(([u,v],i)=>i?path.lineTo(u*unit,v*unit):path.moveTo(u*unit,v*unit));
        path.closePath();
      }
      mx.fill(path,'evenodd');
      const alpha=mx.getImageData(0,0,size,size).data;
      for(let k=0;k<data.length;k+=4){
        if(!alpha[k+3])continue;
        const weight=alpha[k+3]/255,light=(data[k]+data[k+1]+data[k+2])/3,shade=Math.min(light-neutral,40)*.55; // The cap stops background light at the fabric edge from glowing.
        for(let channel=0;channel<3;channel++)data[k+channel]+=(target[channel]+shade-data[k+channel])*weight;
      }
    };
    tint(group.collar,trims.collar); // The neck opening is a second polygon, cut out by the even-odd fill.
    tint(group.cuffs,trims.cuffs);
    x.putImageData(pixels,0,0);
  }
  textured.set(key,c);return c;
}
const geometry = (index,draft) => photoView(draft,index) ?? views[index];
let poloSheet, peopleSheet;
const baseCache = new Map();
const lightCache = new Map();
function fabricLight(index,draft){
  const p=photoView(draft,index),key=p?p.url+'|'+(draft?.material??''):index;
  if(!lightCache.has(key))lightCache.set(key,base('polo',index,'#eee9dc',draft).getContext('2d').getImageData(0,0,512,512).data);
  return lightCache.get(key);
}
function foldPoint(area,p){
  if(!area.surface)return p;
  const data=fabricLight(area.tile,null),x=Math.round(p[0]*511),y=Math.round(p[1]*511);
  const light=(dx,dy)=>{const q=(Math.max(0,Math.min(511,y+dy))*512+Math.max(0,Math.min(511,x+dx)))*4;return (data[q]+data[q+1]+data[q+2])/3;};
  const limit=v=>Math.max(-.003,Math.min(.003,v));
  return [p[0]+limit((light(-4,0)-light(4,0))*.00012),p[1]+limit((light(0,-4)-light(0,4))*.00012)];
}
export function imageFrom(src) {
  return new Promise((resolve,reject)=>{
    const img=new Image(),finish=error=>{clearTimeout(timer);img.onload=null;img.onerror=null;if(error)reject(new Error('Template read failed. Retry without changing the draft.'));else resolve(img);};
    const timer=setTimeout(()=>{finish(true);img.src='';},30000);
    img.onload=()=>finish(false);img.onerror=()=>finish(true);img.src=src;
  });
}
export async function decodeArtwork(blob){
  const original=await createImageBitmap(blob),scale=Math.min(1,1024/original.width,1024/original.height);
  if(scale===1)return original;
  try{return await createImageBitmap(original,{resizeWidth:Math.max(1,Math.round(original.width*scale)),resizeHeight:Math.max(1,Math.round(original.height*scale)),resizeQuality:'high'});}
  finally{original.close();}
}
let loading,peopleLoading;
const photoLoads = new Map();
/** Loads the synthetic sheets plus the calibrated photos of one material/colour. @param {boolean} includePeople @param {{front?:{url:string},back?:{url:string}}} [set] */
export function loadTemplates(includePeople=false,set={}){
  if(!loading)loading=imageFrom('/design-templates/polo-demo-v1/polo-views.png').then(polo=>{poloSheet=polo;}).catch(error=>{loading=undefined;throw error;});
  const own=[set.front,set.back].filter(Boolean).map(p=>{
    if(!photoLoads.has(p.url))photoLoads.set(p.url,imageFrom(p.url).then(img=>{photos.set(p.url,img);}).catch(error=>{photoLoads.delete(p.url);throw error;}));
    return photoLoads.get(p.url);
  });
  if(includePeople&&!peopleLoading)peopleLoading=imageFrom('/design-templates/polo-demo-v1/people.png').then(people=>{peopleSheet=people;}).catch(error=>{peopleLoading=undefined;throw error;});
  return Promise.all([loading,...own,...(includePeople?[peopleLoading]:[])]);
}
/** @param {string} side @param {string} colour @param {any} draft */
/** The artwork as the chosen print method shows it on flat, evenly lit fabric (design canvas). Cached per image and method. */
const lookCache=new Map();
// Real limits used for the artwork palette: screen print up to 8 spot inks, vinyl up to 5 film colours, embroidery up to 12 threads shown.
const inkLimit={screen_print:8,vinyl:5,embroidery:12};
// Embroidery: within each thread colour region, pixels nearer than 2.5 mm to the region's edge (borders, and whole narrow strokes
// such as letters) get satin stitches across the stroke; wider insides get tatami fill. Returns the stitch tangent per pixel
// (radians, or null for tatami). Distances by a two-pass chamfer on the palette-index map.
function stitchField(p,w,h,pal,mmPx){
  const idx=new Int16Array(w*h).fill(-1);
  for(let i=0;i<w*h;i++){if(p[i*4+3]<128)continue;let best=0,bd=1e12;pal.forEach((c,j)=>{const d=(c[0]-p[i*4])**2+(c[1]-p[i*4+1])**2+(c[2]-p[i*4+2])**2;if(d<bd){bd=d;best=j;}});idx[i]=best;}
  const D=new Float32Array(w*h).fill(1e9);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(idx[i]<0){D[i]=0;continue;}
    const same=(xx,yy)=>xx>=0&&yy>=0&&xx<w&&yy<h&&idx[yy*w+xx]===idx[i];if(!same(x-1,y)||!same(x+1,y)||!same(x,y-1)||!same(x,y+1))D[i]=1;}
  const pass=(order)=>{for(const y of order.ys)for(const x of order.xs){const i=y*w+x;if(D[i]<=1)continue;let v=D[i];
    for(const [dx,dy,c] of order.n){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=w||yy>=h||idx[yy*w+xx]!==idx[i]&&D[yy*w+xx]!==0)continue;v=Math.min(v,D[yy*w+xx]+c);}D[i]=v;}};
  const xs=[...Array(w).keys()],ys=[...Array(h).keys()];
  pass({xs,ys,n:[[-1,0,1],[0,-1,1],[-1,-1,1.414],[1,-1,1.414]]});
  pass({xs:xs.slice().reverse(),ys:ys.slice().reverse(),n:[[1,0,1],[0,1,1],[1,1,1.414],[-1,1,1.414]]});
  const band=2.5/mmPx,out=new Array(w*h).fill(null);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(idx[i]<0||D[i]>band)continue;
    const gx=D[i+1]-D[i-1],gy=D[i+w]-D[i-w];out[i]=Math.atan2(gy,gx)+Math.PI/2;}  // tangent = along the edge
  return out;
}
/** True for a dark garment colour (#rrggbb), where DTG prints on a white underbase. */
export function darkGarment(hex){if(!/^#[0-9a-f]{6}$/i.test(hex??""))return false;const v=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));return (v[0]+v[1]+v[2])/3<110;}
export function printLookUrl(url,method,gradient=false,widthMm=100,colors,dark=false){
  const key=url+'|'+method+'|'+gradient+'|'+widthMm+'|'+(colors??'')+'|'+dark;
  if(!lookCache.has(key))lookCache.set(key,imageFrom(url).then(img=>{
    const scale=Math.min(1,1024/Math.max(img.width,img.height)),w=Math.max(1,Math.round(img.width*scale)),h=Math.max(1,Math.round(img.height*scale));
    const mmPx=widthMm/w,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});
    // Detail a method cannot hold is softened first: thread is about 0.4 mm thick; DTG and dye bleed slightly into the fibres.
    // DTG on a dark garment sits on a white underbase, so its edges stay crisp (no bleed blur).
    const soften={embroidery:.45,dtg:dark?0:.15,sublimation:.2}[method];if(soften)x.filter=`blur(${Math.max(.3,soften/mmPx)}px)`;
    x.drawImage(img,0,0,w,h);x.filter='none';
    const d=x.getImageData(0,0,w,h),p=d.data;
    const k=widthMm*2.5/w,limit=inkLimit[method],pal=limit?inkPalette(p,Math.min(limit,colors||limit)):undefined;
    const field=method==='embroidery'&&pal?.length?stitchField(p,w,h,pal,mmPx):null;
    for(let y=0;y<h;y++)for(let i=0;i<w;i++){const q=(y*w+i)*4;if(!p[q+3])continue;
      if(dark&&method==='dtg'){const u=dtgUnderbase(p[q],p[q+1],p[q+2]);p[q]=u[0];p[q+1]=u[1];p[q+2]=u[2];}
      const v=methodLook(method,p[q],p[q+1],p[q+2],p[q+3],1,i*k,y*k,gradient,pal,field?field[y*w+i]:undefined);p[q]=Math.min(255,v[0]);p[q+1]=Math.min(255,v[1]);p[q+2]=Math.min(255,v[2]);p[q+3]=v[3];}
    x.putImageData(d,0,0);
    // Plastisol ink, vinyl film and thread sit on top of the fabric: a faint shadow under the edge shows the raised layer.
    const lift={screen_print:.25,vinyl:.35,embroidery:.6}[method];
    if(!lift)return c.toDataURL('image/png');
    const o=document.createElement('canvas');o.width=w;o.height=h;const ox=o.getContext('2d');const off=Math.max(1,lift/mmPx);
    ox.filter=`brightness(0) blur(${off*.6}px)`;ox.globalAlpha=.28;ox.drawImage(c,off*.6,off);ox.filter='none';ox.globalAlpha=1;ox.drawImage(c,0,0);
    return o.toDataURL('image/png');
  }).catch(e=>{lookCache.delete(key);throw e;}));
  return lookCache.get(key);
}
export function editorBackground(side,colour,draft){
  const tile=side==='Front'?0:4,view=geometry(tile,draft),s=surfaceOf(draft,side.toLowerCase());
  return {url:base('polo',tile,colour,draft).toDataURL('image/png'),x:-view.origin[0]*s.w/view.u[0],y:-view.origin[1]*s.h/view.v[1],width:s.w/view.u[0],height:s.h/view.v[1]};
}
function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));}
function base(kind,index,colour,draft){
  const photo=kind==='polo'?photoView(draft,index):null;
  const key=photo?photo.url+'|'+(draft?.material??'')+'|'+(draft?.trims?.collar??'')+'|'+(draft?.trims?.cuffs??''):`${kind}-${index}-${colour}`; if(baseCache.has(key))return baseCache.get(key);
  const canvas=document.createElement('canvas');const c=canvas.getContext('2d',{willReadFrequently:true});
  canvas.width=512;canvas.height=kind==='polo'?512:1024;
  if(photo){
    // The photo already shows the chosen colour; it is also its own lighting reference.
    c.drawImage(fabricPhoto(draft,photo,512),0,0,512,512);
    baseCache.set(key,canvas);return canvas;
  }
  const source=kind==='polo'?poloSheet:peopleSheet;
  const sw=source.width/3,sh=kind==='polo'?source.height/2:source.height;
  c.drawImage(source,(index%3)*sw,kind==='polo'?Math.floor(index/3)*sh:0,sw,sh,0,0,canvas.width,canvas.height);
  if(colour!=='#eee9dc'){
    let mask;
    if(kind==='person'){
      const m=document.createElement('canvas');m.width=512;m.height=1024;const mc=m.getContext('2d');
      mc.beginPath();people[index].mask.forEach(([x,y],i)=>i?mc.lineTo(x*512,y*1024):mc.moveTo(x*512,y*1024));mc.closePath();mc.fill();mask=mc.getImageData(0,0,512,1024).data;
    }
    const pixels=c.getImageData(0,0,canvas.width,canvas.height),d=pixels.data, target=rgb(colour);
    for(let p=0;p<d.length;p+=4){
      const r=d[p],g=d[p+1],b=d[p+2];
      const cloth=r>120&&g>115&&b>100&&r-b>3&&r-b<40&&Math.abs(r-g)<18&&g-b<28;
      if(cloth&&(!mask||mask[p+3])){
        const shade=Math.min(1.13,(r+g+b)/3/235);
        const blend=Math.min(1,(r-b-3)/5);
        for(let ch=0;ch<3;ch++)d[p+ch]=Math.min(255,target[ch]*shade)*blend+d[p+ch]*(1-blend);
      }
    }
    c.putImageData(pixels,0,0);
  }
  baseCache.set(key,canvas);return canvas;
}
// Owner 2026-12-03: Try on looked far worse than Design (embroidery worst). The print-look image (up to 1024 px) was drawn
// 25–50× smaller with the canvas's default low-quality scaling, so stitches and halftone dots aliased into moiré and blotches.
// Downscale by halving steps with high-quality smoothing instead, so detail below a pixel averages out like it does to the eye.
const mipCache=new WeakMap();
export function fitted(image,w,h){
  w=Math.max(1,Math.round(w));h=Math.max(1,Math.round(h));
  if(image.width<=w*2&&image.height<=h*2)return image;
  let per=mipCache.get(image);if(!per){per=new Map();mipCache.set(image,per);}
  const key=w+'x'+h;if(per.has(key))return per.get(key);
  let src=image,sw=image.width,sh=image.height;
  while(sw>w*2||sh>h*2){sw=Math.max(w,Math.ceil(sw/2));sh=Math.max(h,Math.ceil(sh/2));
    const c=document.createElement('canvas');c.width=sw;c.height=sh;const x=c.getContext('2d');x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(src,0,0,sw,sh);src=c;}
  per.set(key,src);return src;
}
function drawArt(ctx,assets,area,side,w,h,s={w:300,h:400}){
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  if(area.surface||area.quad){
    const plane=document.createElement('canvas');plane.width=600;plane.height=800;
    const pc=plane.getContext('2d');pc.imageSmoothingEnabled=true;pc.imageSmoothingQuality='high';
    for(const a of assets.filter(a=>a.side===side))pc.drawImage(fitted(a.image,a.w*2,a.h*2),a.x*2,a.y*2,a.w*2,a.h*2);
    const cols=12,rows=16,triangles=[];
    const point=(x,y)=>{const p=foldPoint(area,surfacePoint(area,x/cols,y/rows));return [p[0]*w,p[1]*h];};
    for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
      const source=[[x*600/cols,y*800/rows],[(x+1)*600/cols,y*800/rows],[(x+1)*600/cols,(y+1)*800/rows],[x*600/cols,(y+1)*800/rows]];
      const target=[point(x,y),point(x+1,y),point(x+1,y+1),point(x,y+1)];
      for(const ids of [[0,1,2],[0,2,3]])triangles.push({source:ids.map(i=>source[i]),target:ids.map(i=>target[i])});
    }
    const warped=document.createElement('canvas');warped.width=w;warped.height=h;
    const wc=warped.getContext('2d'),pixels=wc.createImageData(w,h);
    pixels.data.set(rasterPrint(pc.getImageData(0,0,600,800).data,600,800,w,h,triangles));
    wc.putImageData(pixels,0,0);ctx.drawImage(warped,0,0);return;
  }
  ctx.save();const {origin:o,u,v}=area;
  ctx.transform(u[0]*w,u[1]*h,v[0]*w,v[1]*h,o[0]*w,o[1]*h);
  ctx.beginPath();ctx.rect(0,0,1,1);ctx.clip();
  // on-screen size of each artwork: the area's u/v span in canvas pixels × the artwork's share of the area
  const pxW=Math.hypot(u[0]*w,u[1]*h)/s.w,pxH=Math.hypot(v[0]*w,v[1]*h)/s.h;
  for(const a of assets.filter(a=>a.side===side))ctx.drawImage(fitted(a.image,a.w*pxW,a.h*pxH),a.x/s.w,a.y/s.h,a.w/s.w,a.h/s.h);
  ctx.restore();
}
export function renderPolo(canvas,draft,viewIndex=0,editor=false){
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,view={...views[viewIndex],...photoView(draft,viewIndex)};
  ctx.clearRect(0,0,w,h);ctx.fillStyle='white';ctx.fillRect(0,0,w,h);ctx.drawImage(view.url&&photos.get(view.url)?fabricPhoto(draft,view,w):base('polo',view.tile,draft.colour,draft),0,0,w,h);
  if(!editor){
    const overlay=document.createElement('canvas');overlay.width=w;overlay.height=h;
    const oc=overlay.getContext('2d',{willReadFrequently:true});
    drawArt(oc,draft.assets,view,view.side,w,h,surfaceOf(draft,view.side));
    // Retain artwork alpha while transferring the blank garment's light/texture.
    const art=oc.getImageData(0,0,w,h),shade=fabricLight(view.tile,draft);
    let sum=0,count=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(!art.data[(y*w+x)*4+3])continue;
      const q=(Math.min(511,Math.floor(y*512/h))*512+Math.min(511,Math.floor(x*512/w)))*4;
      sum+=(shade[q]+shade[q+1]+shade[q+2])/3;count++;
    }
    const fabric=sum/(count||1),mm=surfaceOf(draft,view.side).w/(view.u[0]*w)*2.5; // pattern units per canvas pixel
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const p=(y*w+x)*4;if(!art.data[p+3])continue;
      const q=(Math.min(511,Math.floor(y*512/h))*512+Math.min(511,Math.floor(x*512/w)))*4;
      let mean=0;
      const sx=Math.min(511,Math.floor(x*512/w)),sy=Math.min(511,Math.floor(y*512/h));
      for(const [dx,dy]of [[-3,0],[3,0],[0,-3],[0,3]]){
        const n=(Math.max(0,Math.min(511,sy+dy))*512+Math.max(0,Math.min(511,sx+dx)))*4;
        mean+=(shade[n]+shade[n+1]+shade[n+2])/12;
      }
      const light=inkLight((shade[q]+shade[q+1]+shade[q+2])/3,mean,fabric);
      // The artwork already carries its print-method look; here it only takes the garment's light and the fabric.
      const f=methodLight(draft.method,fabricFeel(draft.material,light,x*512/w,y*512/h),fabric<110);
      for(let k=0;k<3;k++)art.data[p+k]=Math.min(255,art.data[p+k]*f);
    }
    oc.putImageData(art,0,0);
    if(view.occlusion){oc.globalCompositeOperation='destination-out';oc.beginPath();view.occlusion.forEach(([x,y],i)=>i?oc.lineTo(x*w,y*h):oc.moveTo(x*w,y*h));oc.closePath();oc.fill();}
    ctx.drawImage(overlay,0,0);
  }else drawArt(ctx,draft.assets,view,view.side,w,h,surfaceOf(draft,view.side));
  if(editor){
    const {origin:o,u,v}=view;ctx.save();ctx.transform(u[0]*w,u[1]*h,v[0]*w,v[1]*h,o[0]*w,o[1]*h);
    ctx.lineWidth=.002;ctx.strokeStyle='#829678';ctx.setLineDash([.012,.009]);ctx.strokeRect(0,0,1,1);
    const a=draft.assets.find(a=>a.id===draft.selected&&a.side===draft.side);
    if(a){ctx.setLineDash([]);ctx.strokeStyle='#637d43';ctx.lineWidth=.004;const s=surfaceOf(draft,view.side);ctx.strokeRect(a.x/s.w,a.y/s.h,a.w/s.w,a.h/s.h);
      ctx.fillStyle='#637d43';for(const [x,y]of[[a.x/s.w,a.y/s.h],[(a.x+a.w)/s.w,a.y/s.h],[a.x/s.w,(a.y+a.h)/s.h],[(a.x+a.w)/s.w,(a.y+a.h)/s.h]])ctx.fillRect(x-.007,y-.007,.014,.014);
    }ctx.restore();
  }
}
export function renderPerson(canvas,draft,index=0){
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  ctx.clearRect(0,0,w,h);ctx.drawImage(base('person',index,draft.colour),0,0,w,h);
  drawArt(ctx,draft.assets,people[index].area,'front',w,h,surfaceOf(draft,'front'));
}
