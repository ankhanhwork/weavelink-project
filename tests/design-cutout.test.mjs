import {test} from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import {alignCutout,plainBackground,maskZones,cutOut} from "../packages/domain/design/background.ts";
const W=1024,H=700;
const raw=async(svg,back)=>{let i=sharp(Buffer.from(svg)).ensureAlpha();if(back)i=i.jpeg({quality:70});const b=back?await i.toBuffer():null;const {data}=await (b?sharp(b).ensureAlpha():i).raw().toBuffer({resolveWithObject:true});return new Uint8ClampedArray(data);};
const word='<g fill="#12306b"><path d="M80 60h60l50 160 50-160h60l-85 240h-50z"/><path fill-rule="evenodd" d="M340 60h150v240h-150zM390 110v140h50v-140z"/><path d="M540 60h55v240h-55z"/><circle cx="700" cy="180" r="45" fill="#d8202c"/></g>';
const page=inner=>`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${inner}</svg>`;
const logo=page(`<rect width="100%" height="100%" fill="#fdfdfd"/>${word}<g fill="#12306b"><path d="M80 360h680v8h-680z"/><path d="M150 430h40v60h-40zM230 430h40v60h-40zM310 430h40v60h-40zM420 430h200v20h-200z"/></g>`);
const rest=`<g fill="#12306b"><path d="M80 360h680v8h-680z"/><path d="M150 430h40v60h-40zM230 430h40v60h-40zM310 430h40v60h-40zM420 430h200v20h-200z"/></g>`;
const wanted=await raw(page(word)),source=await raw(logo,true);
function wrong(out){let n=0,of=0;for(let i=3;i<out.length;i+=4){if(wanted[i]>127)of++;if((out[i]>127)!==(wanted[i]>127))n++;}return n/of;}
const cut=(reply,hint)=>{const fit=alignCutout(source,reply,W,H,{back:plainBackground(source,W,H),...hint});
  const mask=new Uint8ClampedArray(W*H*4);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const a=Math.round((x-fit.tx)/fit.sx),b=Math.round((y-fit.ty)/fit.sy);if(a>=0&&b>=0&&a<W&&b<H)mask[(y*W+x)*4+3]=reply[(b*W+a)*4+3];}
  return {fit,out:cutOut(source,maskZones(mask,W,H,20),W,plainBackground(source,W,H))};};
for(const [name,move] of [["left in place","translate(0 0)"],["moved to the middle","translate(75 170)"],["moved and enlarged","translate(-20 130) scale(1.22)"],["moved, shrunk and slightly stretched","translate(200 210) scale(.74 .78)"]])
  test(`a kept part that the AI ${name} is cut from its real place`,async()=>{
    const {fit,out}=cut(await raw(page(`<g transform="${move}">${word.replace("#12306b","#0b2a70")}</g>`)));
    assert.ok(fit.error<40,`error ${fit.error}`);assert.ok(wrong(out)<.02,`wrong ${wrong(out)}`);
  });
test('a whole logo whose lines the AI moved separately is still cut exactly',async()=>{
  const {fit,out}=cut(await raw(page(`<g transform="translate(-10 -14) scale(1.04)">${word}</g><g transform="translate(-10 -30) scale(1.04)">${rest}</g>`))),all=await raw(page(word+rest));
  assert.ok(fit.error<70,`error ${fit.error}`);let n=0,of=0;for(let i=3;i<out.length;i+=4){if(all[i]>127)of++;if((out[i]>127)!==(all[i]>127))n++;}assert.ok(n/of<.02,`wrong ${n/of}`);
});
test('soft edges lose the background colour, so no light rim shows on a dark garment',()=>{
  const row=[[255,255,255],[255,255,255],[137,157,181],[18,58,107],[18,58,107]].flatMap(c=>[...c,255]),zones=row.map((_,i)=>[0,255,255,255][i%4]);
  const out=cutOut(new Uint8ClampedArray(row),new Uint8ClampedArray(zones),5,[255,255,255]);
  assert.deepEqual([out[3],out[7],out[15],out[19]],[0,0,255,255]);assert.ok(Math.abs(out[11]-127)<4);assert.ok(Math.abs(out[8]-18)<4&&Math.abs(out[10]-107)<4);
});
test('a whole logo that the AI squeezed by 8% is still cut exactly',async()=>{
  const {fit,out}=cut(await raw(page(`<g transform="translate(-15 -20) scale(1.08 .995)">${word}${rest}</g>`))),all=await raw(page(word+rest));
  assert.ok(fit.error<40,`error ${fit.error}`);let n=0,of=0;for(let i=3;i<out.length;i+=4){if(all[i]>127)of++;if((out[i]>127)!==(all[i]>127))n++;}assert.ok(n/of<.02,`wrong ${n/of}`);
});
test("the customer's paint does not break the match and picks the right one of two equal shapes",async()=>{
  const star=x=>`<path fill="#c22" d="M${x} 300h120v120h-120z"/><circle cx="${x+60}" cy="260" r="50" fill="#124"/>`;
  const two=await raw(page(`<rect width="100%" height="100%" fill="#fff"/>${star(120)}${star(700)}`)),reply=await raw(page(star(450)));
  const tinted=await raw(page(`<rect width="100%" height="100%" fill="#fff"/>${star(120)}${star(700)}<rect x="690" y="200" width="150" height="230" fill="#f0f" opacity=".5"/>`));
  const fit=alignCutout(two,reply,W,H,{tinted,near:[760,315]});assert.ok(Math.abs(fit.tx-250)<4&&Math.abs(fit.ty)<4,JSON.stringify(fit));
});
test("a reply that shows something else is reported as a bad match, and an empty reply as no match",async()=>{
  assert.equal(alignCutout(source,new Uint8ClampedArray(W*H*4),W,H),null);
  assert.ok(alignCutout(source,await raw(page('<rect x="200" y="200" width="400" height="300" fill="#1fd01f"/>')),W,H).error>70);
});
test('a part of a real photo that the AI moved is found again',async()=>{
  const {data}=await sharp('apps/storefront/public/images/dony-workshop-hero.png').resize(W,H,{fit:'cover'}).ensureAlpha().raw().toBuffer({resolveWithObject:true}),photo=new Uint8ClampedArray(data),reply=new Uint8ClampedArray(W*H*4);
  for(let y=200;y<600;y++)for(let x=250;x<520;x++)if(((x-385)/130)**2+((y-400)/195)**2<1){const to=((y-60)*W+x+150)*4,from=(y*W+x)*4;for(let k=0;k<4;k++)reply[to+k]=photo[from+k];}
  assert.equal(plainBackground(photo,W,H),null);const fit=alignCutout(photo,reply,W,H);
  assert.ok(Math.abs(fit.sx-1)<.01&&Math.abs(fit.tx+150)<6&&Math.abs(fit.ty-60)<6,JSON.stringify(fit));
});
