import test from 'node:test';
import assert from 'node:assert/strict';
import {samplePrint,rasterPrint,inkLight} from '../packages/domain/design/print-surface.js';
test('transparent edge retains ink hue instead of a dark fringe',()=>{
  const edge=samplePrint(new Uint8ClampedArray([255,80,20,255,0,0,0,0]),2,1,.5,0);
  assert.deepEqual(edge,[255,80,20,127.5]);
});
test('shared triangle edge has neither an alpha hole nor doubled opacity',()=>{
  const source=new Uint8ClampedArray(4*4*4);for(let p=0;p<source.length;p+=4)source.set([250,100,50,128],p);
  const points=[[0,0],[16,0],[16,16],[0,16]],uv=[[0,0],[4,0],[4,4],[0,4]];
  const triangles=[[0,1,2],[0,2,3]].map(ids=>({source:ids.map(i=>uv[i]),target:ids.map(i=>points[i])}));
  const out=rasterPrint(source,4,4,16,16,triangles);
  for(let p=0;p<out.length;p+=4)assert.deepEqual([...out.slice(p,p+4)],[250,100,50,128]);
});
test('blank regions remain transparent outside projected print area',()=>{
  const out=rasterPrint(new Uint8ClampedArray([255,0,0,255]),1,1,4,4,[{source:[[0,0],[1,0],[0,1]],target:[[1,1],[3,1],[1,3]]}]);
  assert.equal(out[3],0);assert.equal(out[(1*4+1)*4+3],255);assert.equal(out[(3*4+3)*4+3],0);
});
test('ink follows garment light and retains texture contrast',()=>{
  assert.ok(inkLight(150,150,235)<inkLight(235,235,235));
  assert.ok(inkLight(200,220,200)<inkLight(200,180,200));
  assert.equal(inkLight(35,35,35),1,'flat dark fabric keeps the ink colour');
});
test('each print method has its own look',async()=>{
  const {methodLook}=await import('../packages/domain/design/print-surface.js');
  const looks=['dtg','screen_print','vinyl','embroidery','sublimation'].map(m=>methodLook(m,200,120,40,200,.9,10,10).map(Math.round).join());
  assert.equal(new Set(looks).size,5);
  assert.ok(methodLook('vinyl',200,120,40,100,1,0,0)[3]<32,'vinyl edges are cut short');assert.equal(methodLook('vinyl',200,120,40,170,1,0,0)[3],255);assert.ok(methodLook('vinyl',200,120,40,128,1,0,0)[3]>0,'edge pixels keep a little alpha so outlines stay smooth');
});
test('the fabric changes how ink shows its texture',async()=>{
  const {fabricFeel}=await import('../packages/domain/design/print-surface.js');
  const looks=['100% cotton','65/35 cotton-polyester','Polyester chống nhăn','Vải kaki bảo hộ'].map(m=>fabricFeel(m,.9,10,10).toFixed(4));
  assert.equal(new Set(looks).size,4);
  assert.ok(Math.abs(fabricFeel('Polyester chống nhăn',.9,0,0)-1)<Math.abs(fabricFeel('100% cotton',.9,0,0)-1),'polyester is smoother than cotton');
});
test('screen print and embroidery mix two inks for gradients instead of hard bands',async()=>{
  const {methodLook}=await import('../packages/domain/design/print-surface.js');
  for(const m of ['screen_print','embroidery']){
    const flat=new Set(),mixed=new Set();
    for(let x=0;x<8;x++)for(let y=0;y<8;y++){flat.add(methodLook(m,150,90,120,255,1,x,y).slice(0,3).map(Math.round).join());mixed.add(methodLook(m,150,90,120,255,1,x,y,true).slice(0,3).map(v=>Math.round(v/8)).join());}
    assert.ok(mixed.size>1,m+' dithers a mid colour between inks');
  }
});
test('each fabric gives the whole garment its own surface',async()=>{
  const {garmentFeel}=await import('../packages/domain/design/print-surface.js');
  const spread=m=>{let lo=9,hi=0;for(let x=0;x<40;x+=.37){const v=garmentFeel(m,x,x*.5);lo=Math.min(lo,v);hi=Math.max(hi,v);}return hi-lo;};
  assert.ok(spread('Vải kaki bảo hộ')>spread('Polyester chống nhăn'),'khaki twill shows, polyester is smooth');
  assert.ok(spread('100% cotton')>spread('Polyester chống nhăn'),'polyester is smoother than cotton up close');
  assert.equal(garmentFeel('',3,4),1);
});
test('print methods follow the reference photos: round halftone dots, satin vs tatami, DTG underbase, vinyl sheen',async()=>{
  const {methodLook,methodLight,dtgUnderbase,stitchRidge}=await import('../packages/domain/design/print-surface.js');
  const pal=[[255,0,0],[0,0,255]],mid=[127,0,128];
  // 50/50 tone: over a 20×20 unit patch the halftone covers both inks in roughly equal parts, as round dots
  let red=0;for(let y=0;y<20;y+=.25)for(let x=0;x<20;x+=.25)if(methodLook('screen_print',...mid,255,1,x,y,true,pal)[0]>200)red++;
  const share=red/6400;assert.ok(share>.3&&share<.7,`two inks mixed, got ${share.toFixed(2)}`);
  // satin follows the stroke: along a horizontal stroke the relief changes with x, not with y
  assert.equal(stitchRidge(3,0,0),stitchRidge(3,5,0));assert.notEqual(stitchRidge(1,0,0),stitchRidge(2,0,0));
  // tatami fill differs from satin and has needle breaks somewhere along a row
  const row=[...Array(200).keys()].map(i=>stitchRidge(i*.1,-i*.1,null));assert.ok(Math.min(...row)<.86);
  // DTG on a dark garment: a little lighter and less saturated; texture shows half as much
  const [r,g,b]=dtgUnderbase(200,40,40);assert.ok(r<200&&g>40);assert.ok(methodLight('dtg',1.2,true)<methodLight('dtg',1.2));
  // vinyl: lit folds get a highlight, shadows stay weak
  assert.ok(methodLight('vinyl',1.2)>1.2&&methodLight('vinyl',.8)>.9);
});
test('ink takes the garment light by method: dye most, vinyl film least',async()=>{
  const {methodLight}=await import('../packages/domain/design/print-surface.js');
  assert.ok(methodLight('sublimation',.8)<methodLight('dtg',.8));assert.ok(methodLight('dtg',.8)<methodLight('vinyl',.8));
});
test('360° view: the front print turns away and hides behind the shirt',async()=>{
  const {spinLogoStrips}=await import('../packages/domain/design/spin.js');
  const frame={top:100,bot:620,cx:360,torso:250},o={side:'front',placement:{x:150,y:50,w:106,h:106},area:{w:406,h:508},frame,front:frame};
  const at=a=>spinLogoStrips({...o,angle:a});
  const full=at(0).length;assert.ok(full>=48);assert.ok(at(88).length<full&&at(88).length>0,'partly hidden at the side');assert.equal(at(100).length,0,'gone past the side');assert.equal(at(180).length,0);
  const s=at(30);for(let i=1;i<s.length;i++)assert.ok(Math.abs(s[i].dx-(s[i-1].dx+s[i-1].dw))<=0||s[i].dx===s[i-1].dx+s[i-1].dw||s[i].dx+s[i].dw===s[i-1].dx,'strips touch without overlap');
  const width=a=>at(a).reduce((s,x)=>s+x.dw,0);assert.ok(width(45)<width(0),'turned print looks narrower');
  assert.equal(spinLogoStrips({...o,side:'back',angle:180}).length,full,'back print faces the camera at 180°');
});
test('360° view on a flat-fronted (box) garment keeps a chest print near the side square at the front',async()=>{
  const {spinLogoStrips}=await import('../packages/domain/design/spin.js');
  const frame={top:50,bot:650,cx:360,torso:294},o={side:'front',placement:{x:0,y:0,w:70,h:70},area:{w:490,h:580},frame,front:frame,chestMm:490};
  const ratio=x=>{const s=spinLogoStrips({...o,...x});return s.reduce((a,v)=>a+v.dw,0)/s[0].dh;};
  assert.ok(ratio({angle:0})<.7,'round section squeezes it');assert.ok(ratio({angle:0,box:6,chestMm:520})>.9,'box section keeps it square');
  const b=a=>spinLogoStrips({...o,box:6,angle:a}).length;assert.ok(b(0)>0);assert.equal(b(180),0,'still hides behind the garment');
});
test('spot inks come from the artwork and gradients mix the two nearest inks',async()=>{
  const {inkPalette,paletteInk}=await import('../packages/domain/design/print-surface.js');
  const px=[];for(let i=0;i<200;i++)px.push(...(i<100?[230,57,70,255]:[255,214,10,255]));
  const pal=inkPalette(new Uint8ClampedArray(px),8);
  assert.equal(pal.length,2,'a two-colour logo needs two inks, not eight');
  assert.deepEqual(paletteInk(pal,230,57,70).map(Math.round),[230,57,70]);
  const mid=[0,.2,.4,.6,.8,.99].map(t=>paletteInk(pal,242,135,40,t)[1]>130);
  assert.ok(mid.includes(true)&&mid.includes(false),'a mid colour is dithered between the two inks');
});
test('fabrics stay distinct at screen size, on dark and light garments with folds',async()=>{
  const {garmentFeel,garmentShade}=await import('../packages/domain/design/print-surface.js');
  const names=['100% cotton','65/35 cotton-polyester','Polyester chống nhăn','Vải kaki bảo hộ'];
  // One screen pixel is about 2 mm: average over it, then compare two fabrics pixel by pixel.
  const patch=(m,lum)=>{const out=[];for(let y=0;y<40;y++)for(let x=0;x<40;x++){let f=0;for(let sy=0;sy<3;sy++)for(let sx=0;sx<3;sx++)f+=garmentFeel(m,(x+(sx+.5)/3)*2,(y+(sy+.5)/3)*2);const fold=lum+18*Math.sin(x/6);out.push(garmentShade(m,fold,fold,lum,f/9,fold));}return out;};  // a soft fold across the patch
  for(const lum of [30,230])for(let i=0;i<names.length;i++)for(let j=i+1;j<names.length;j++){
    const a=patch(names[i],lum),b=patch(names[j],lum),diff=a.reduce((s,v,k)=>s+Math.abs(v-b[k]),0)/a.length;
    // 1.5 (was 2): the owner halved the khaki twill on 2026-12-03; it still differs from 65/35 by direction (diagonal vs vertical).
    assert.ok(diff>1.5,`${names[i]} vs ${names[j]} at brightness ${lum}: ${diff.toFixed(2)} levels`);
  }
});
test('artwork may not cover buttons, zips or pockets',async()=>{
  const {blockedBy,noPrintZones}=await import('../packages/domain/design/no-print.ts');
  const logo=(x,y,w=70,h=70)=>({side:'Front',x_mm:x,y_mm:y,width_mm:w,height_mm:h});
  assert.equal(blockedBy(logo(270,60),'shirt_office'),null,'left chest beside the placket is fine');
  assert.equal(blockedBy(logo(170,200),'shirt_office')?.label,'Button placket');
  assert.equal(blockedBy(logo(170,100),'polo'),null,'below the short polo placket is fine');
  assert.equal(blockedBy(logo(40,380),'jacket_single')?.label,'Pocket');
  assert.equal(blockedBy({...logo(170,200),side:'Back'},'jacket_single'),null,'backs have no closures');
  assert.equal(noPrintZones('tee_crew_short','Front').length,0);
});
test('no-print zones follow the centre line of a wider print area',async()=>{
  const {noPrintZones}=await import('../packages/domain/design/no-print.ts');
  const [z]=noPrintZones('shirt_office','Front',480);
  assert.equal(z.x_mm+z.width_mm/2,240,'placket stays centred');
});
