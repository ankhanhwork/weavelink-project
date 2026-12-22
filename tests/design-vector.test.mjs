import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {isLogoSvg,suggestColours,mainColours} from '../packages/domain/design/vector.ts';
import {traceLogo} from '../apps/storefront/src/lib/logo-vector.ts';
const sharp=createRequire(new URL('../apps/storefront/package.json',import.meta.url))('sharp');
const art='<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><circle cx="110" cy="150" r="90" fill="#d02020"/><circle cx="110" cy="150" r="40" fill="#ffffff"/><rect x="230" y="60" width="140" height="180" fill="#103080"/></svg>';
const raw=async(input,size)=>{const {data,info}=await sharp(input,size).ensureAlpha().raw().toBuffer({resolveWithObject:true});return {data:new Uint8ClampedArray(data),width:info.width,height:info.height};};
test('a flat logo becomes a small SVG that redraws the same colours and transparency at a larger size',async()=>{
 const image=await raw(Buffer.from(art)),best=suggestColours(image.data,image.width);
 assert.deepEqual(best,{count:3,photo:false});
 const svg=traceLogo(image,best.count);assert.ok(isLogoSvg(svg));assert.ok(svg.length<20000);
 const big=await raw(await sharp(Buffer.from(svg),{density:144}).resize(1600,1200).png().toBuffer());
 const at=(x,y)=>[...big.data.slice((y*1600+x)*4,(y*1600+x)*4+4)];
 for(const [x,y,want] of [[440-260,600,[208,32,32,255]],[440,600,[255,255,255,255]],[1200,600,[16,48,128,255]]])at(x,y).forEach((v,i)=>assert.ok(Math.abs(v-want[i])<=4,`${x},${y}: ${at(x,y)}`));
 assert.equal(at(20,20)[3],0);
});
test('an AI redraw gets the original brand colours back, and only for close matches',async()=>{
 const svg=traceLogo(await raw(Buffer.from(art)),3,[[200,45,45],[210,34,34],[0,200,0]]);
 assert.ok(svg.includes('#d22222'));assert.ok(svg.includes('#103080'));assert.ok(svg.includes('#ffffff'));assert.ok(!svg.includes('#d02020'));
});
test('soft edges of a blurry logo do not become extra colours, and noise reads as a photo',async()=>{
 const blurry=await sharp(await sharp(Buffer.from(art)).flatten({background:'#fff'}).resize(100).jpeg({quality:70}).toBuffer()).resize(1200,900).png().toBuffer(),image=await raw(blurry);
 assert.equal(suggestColours(image.data,image.width).count,3);
 let seed=7;const noise=new Uint8ClampedArray(200*200*4).map((_,i)=>i%4===3?255:(seed=(seed*1103515245+12345)&0x7fffffff)>>16&255);
 assert.deepEqual(suggestColours(noise,200),{count:8,photo:true});
 assert.deepEqual(mainColours(new Uint8ClampedArray(16),2,3).colours,[]);
 assert.throws(()=>traceLogo({data:new Uint8ClampedArray(400),width:10,height:10},3),/empty/);
});
test('only the exact shape the tool writes is accepted as a vector file',()=>{
 const good='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path fill="#ff0000" stroke="#ff0000" fill-rule="evenodd" stroke-linejoin="round" d="M 0 0 L 5 5 Z"/></svg>';
 assert.ok(isLogoSvg(good));
 for(const bad of ['',good.replace('<path','<script>alert(1)</script><path'),good.replace('fill-rule','onload="x()" fill-rule'),good.replace('"M 0 0 L 5 5 Z"','"M 0 0" href="https://evil.example"'),good.replace('viewBox','onload="x" viewBox'),good.replace('</svg>','<image href="x"/></svg>'),good+'<!-- -->','<?xml version="1.0"?>'+good,good.replace('Z"/>','Z"/>'+' '.repeat(2097152))])assert.equal(isLogoSvg(bad),false,bad.slice(0,120));
});
test('a colour used only in small text keeps its own colour',async()=>{
 const small='<svg xmlns="http://www.w3.org/2000/svg" width="360" height="240"><rect width="360" height="240" fill="#fff"/><circle cx="180" cy="80" r="58" fill="#0b4a8f"/><path d="M150 95 L180 42 L210 95 Z" fill="#f5b400"/><path d="'+Array.from({length:24},(_,i)=>'M'+(85+i*8)+' 200 v15').join(' ')+'" stroke="#d0021b" stroke-width="2.4"/></svg>';
 for(const blur of [0,.6]){
  const image=await raw(blur?await sharp(Buffer.from(small)).blur(blur).png().toBuffer():Buffer.from(small)),best=suggestColours(image.data,image.width);
  assert.deepEqual(best,{count:4,photo:false},`blur ${blur}`);
  assert.ok(mainColours(image.data,image.width,4).colours.some(([r,g,b])=>r>180&&g<90&&b<100));
 }
});
test('small coloured text survives JPEG compression, and compression adds no colours of its own',async()=>{
 const strokes=(x,y,colour)=>`<path d="${Array.from({length:24},(_,i)=>`M${x+i*8} ${y} v15`).join(' ')}" stroke="${colour}" stroke-width="2.4"/>`;
 const logo=text=>`<svg xmlns="http://www.w3.org/2000/svg" width="360" height="240"><rect width="360" height="240" fill="#fff"/><circle cx="180" cy="80" r="58" fill="#0b4a8f"/><path d="M150 95 L180 42 L210 95 Z" fill="#f5b400"/>${text}</svg>`;
 const count=async(svg,quality)=>{const image=await raw(await sharp(await sharp(Buffer.from(svg)).jpeg({quality}).toBuffer()).resize(1536).png().toBuffer());return suggestColours(image.data,image.width).count;};
 for(const quality of [90,80]){
  assert.equal(await count(logo(strokes(85,200,'#d0021b')),quality),4,`red, quality ${quality}`);
  // Green is also what a soft edge between the blue and the yellow looks like; here neither is next to it.
  assert.equal(await count(logo(strokes(85,200,'#1a8f3c')),quality),4,`green, quality ${quality}`);
  assert.equal(await count(logo(strokes(85,200,'#0b4a8f')),quality),3,`a known colour, quality ${quality}`);
  assert.equal(await count(logo(''),quality),3,`no text, quality ${quality}`);
 }
});
test('asking for one more colour finds a muted thin colour before it splits a flat one',async()=>{
 const strokes=(y,colour)=>`<path d="${Array.from({length:30},(_,i)=>`M${60+i*9} ${y} v17`).join(' ')}" stroke="${colour}" stroke-width="2.6"/>`;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="#fff"/><rect x="40" y="30" width="320" height="120" fill="#222"/>${strokes(185,'#d00000')}${strokes(235,'#2a7f3f')}</svg>`;
 const image=await raw(await sharp(await sharp(Buffer.from(svg)).jpeg({quality:80}).toBuffer()).resize(1536).png().toBuffer());
 const {colours}=mainColours(image.data,image.width,4);
 assert.ok(colours.some(([r,g,b])=>r-g>80&&r-b>80),'red');assert.ok(colours.some(([r,g,b])=>g-r>15&&g-b>10),'green');
});
