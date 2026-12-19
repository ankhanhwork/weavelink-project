// Cuts each garment out of its 360° photos (front view) for the Catalog showroom, and records the square crop
// so the product page's 360° view lines up with the cut-out. Run from the repo root: node tools/build_showroom_cutouts.mjs
import {createRequire} from "node:module";
import {mkdir,readFile,readdir,writeFile} from "node:fs/promises";
const sharp=createRequire(new URL("../apps/storefront/package.json",import.meta.url))("sharp");
const src="apps/storefront/public/design-templates",out="apps/storefront/public/images/showroom",SIZE=560;
await mkdir(out,{recursive:true});
const crops={};
for(const folder of (await readdir(src)).filter(f=>f.endsWith("-spin-v1")))for(const colour of ["white","navy","black"]){
  const dir=`${src}/${folder}/${colour}`,{frames}=JSON.parse(await readFile(`${dir}/frames.json`,"utf8"));
  // Tighten the matte slightly so no studio backdrop shows around the edge.
  const matte=i=>sharp(`${dir}/m${String(i).padStart(2,"0")}.png`).greyscale().linear(1.7,-110).raw().toBuffer({resolveWithObject:true});
  // The crop holds the garment at every angle: a sleeve can hang lower in a side view than in the front view.
  let l=1e9,r=0,t=1e9,b=0,s=0;
  for(let i=0;i<frames.length;i+=3){const {data,info}=await matte(i);s=info.width;for(let y=0;y<s;y++)for(let x=0;x<s;x++)if(data[(y*s+x)*info.channels]>128){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}}
  const span=Math.min(s,Math.round(Math.max(r-l,b-t)*1.04)),fit=v=>Math.max(0,Math.min(s-span,Math.round(v-span/2)));
  const left=fit((l+r)/2),top=fit((t+b)/2),{data:alpha,info}=await matte(0);
  let first=0;while(alpha[first*info.channels]<=128)first++;
  // Last value: how far below the crop's top edge the front view starts, so it can hang from the Catalog rail.
  crops[`${folder}/${colour}`]=[left,top,span,Number(((Math.floor(first/s)-top)/span).toFixed(3))];
  const rgba=await sharp(`${dir}/00.webp`).ensureAlpha().raw().toBuffer();
  for(let k=0;k<s*s;k++)rgba[k*4+3]=alpha[k*info.channels];
  await sharp(rgba,{raw:{width:s,height:s,channels:4}}).extract({left,top,width:span,height:span}).resize(SIZE,SIZE).webp({quality:80,alphaQuality:90}).toFile(`${out}/${folder.replace("-spin-v1","")}-${colour}-front.webp`);
}
await writeFile("apps/storefront/src/lib/showroom-crops.json",JSON.stringify(crops)+"\n");
console.log(Object.keys(crops).length,"garment colours");
