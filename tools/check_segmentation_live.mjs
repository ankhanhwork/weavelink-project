// S21 synthetic evaluation through localhost Storefront -> n8n image edit. One provider call per artwork (budget-capped).
// Usage: node tools/check_segmentation_live.mjs <output-dir>
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {segmentationLayout} from '../packages/domain/design/background.ts';
process.loadEnvFile(new URL('../.env',import.meta.url));
const sharp=createRequire(new URL('../apps/storefront/package.json',import.meta.url))('sharp');
const origin=process.env.STOREFRONT_ORIGIN,out=process.argv[2];
assert.ok(origin?.startsWith('http://localhost'),'Local Storefront only');assert.ok(process.env.DEMO_CUSTOMER_PASSWORD);assert.ok(out,'Output directory required');
mkdirSync(out,{recursive:true});
// Synthetic artworks: subject pixels are known exactly, so preservation and background removal are measurable.
const artworks={
 'logo-holes':{w:1200,h:800,svg:`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="1200" height="800" fill="#ffffff"/><circle cx="300" cy="400" r="190" fill="#0b2a5b"/><circle cx="300" cy="400" r="90" fill="#ffffff"/><text x="560" y="470" font-family="Arial" font-weight="700" font-size="220" fill="#c9a227">DOA</text></svg>`},
 'mascot-gradient':{w:900,h:900,svg:`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9ad0f5"/><stop offset="1" stop-color="#f7c59f"/></linearGradient></defs><rect width="900" height="900" fill="url(#g)"/><circle cx="450" cy="420" r="230" fill="#e4572e"/><circle cx="370" cy="370" r="35" fill="#ffffff"/><circle cx="530" cy="370" r="35" fill="#ffffff"/><circle cx="370" cy="370" r="15" fill="#111111"/><circle cx="530" cy="370" r="15" fill="#111111"/><rect x="360" y="500" width="180" height="40" rx="20" fill="#111111"/></svg>`},
};
let cookie;
const post=(path,body,type='application/json')=>fetch(`${origin}${path}`,{method:'POST',headers:{Origin:origin,'Content-Type':type,...(cookie?{Cookie:cookie}:{})},body,signal:AbortSignal.timeout(120000)});
const report=[];
try{
 assert.equal((await post('/api/designs/segment',Buffer.alloc(10),'image/png')).status,401);
 const login=await post('/api/auth/login',JSON.stringify({email:'demo.user07@example.invalid',password:process.env.DEMO_CUSTOMER_PASSWORD}));assert.equal(login.status,200);
 cookie=login.headers.get('set-cookie')?.split(';')[0];assert.ok(cookie);
 for(const [name,{w,h,svg}] of Object.entries(artworks)){
  const original=await sharp(Buffer.from(svg)).png().toBuffer(),subject=await sharp(Buffer.from(svg.replace(/<rect width="\d+" height="\d+" fill="[^"]+"\/>/,''))).ensureAlpha().raw().toBuffer();
  const l=segmentationLayout(w,h);
  const padded=await sharp({create:{width:l.width,height:l.height,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite([{input:await sharp(original).resize(l.innerWidth,l.innerHeight).png().toBuffer(),left:l.left,top:l.top}]).png().toBuffer();
  const started=Date.now(),response=await post('/api/designs/segment',padded,'image/png');
  if(response.status!==200){report.push({name,status:response.status,error:(await response.json().catch(()=>({}))).error?.code});continue;}
  const mask=Buffer.from(await response.arrayBuffer());
  const alpha=await sharp(mask).extract({left:l.left,top:l.top,width:l.innerWidth,height:l.innerHeight}).resize(w,h).ensureAlpha().extractChannel(3).raw().toBuffer();
  const rgb=await sharp(original).removeAlpha().raw().toBuffer();
  const result=await sharp(rgb,{raw:{width:w,height:h,channels:3}}).joinChannel(alpha,{raw:{width:w,height:h,channels:1}}).png().toBuffer();
  await sharp(mask).toFile(`${out}/${name}-provider.png`);await sharp(result).toFile(`${out}/${name}-result.png`);
  // Review image: result over a checkerboard.
  const tile=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><pattern id="c" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#ddd"/><rect width="20" height="20" fill="#fff"/><rect x="20" y="20" width="20" height="20" fill="#fff"/></pattern></defs><rect width="${w}" height="${h}" fill="url(#c)"/></svg>`);
  await sharp(tile).composite([{input:result}]).png().toFile(`${out}/${name}-review.png`);
  let subjectKept=0,subjectTotal=0,backgroundCleared=0,backgroundTotal=0;
  for(let i=0;i<w*h;i++){const isSubject=subject[i*4+3]>127;if(isSubject){subjectTotal++;if(alpha[i]>200)subjectKept++;}else{backgroundTotal++;if(alpha[i]<55)backgroundCleared++;}}
  report.push({name,status:200,seconds:Math.round((Date.now()-started)/1000),subject_kept:+(subjectKept/subjectTotal).toFixed(3),background_cleared:+(backgroundCleared/backgroundTotal).toFixed(3)});
 }
}finally{if(cookie)await post('/api/auth/logout','{}');}
console.log(JSON.stringify({report},null,1));
