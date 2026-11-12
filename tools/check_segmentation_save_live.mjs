// S21/S20 end-to-end: upload original + subject-segmented artwork, save an immutable version, reopen it.
// Usage: node tools/check_segmentation_save_live.mjs <processed-png> ; persists one synthetic design and two synthetic assets for the demo Customer.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
process.loadEnvFile(new URL('../.env',import.meta.url));
const sharp=createRequire(new URL('../apps/storefront/package.json',import.meta.url))('sharp');
const origin=process.env.STOREFRONT_ORIGIN,processedPath=process.argv[2];
assert.ok(origin?.startsWith('http://localhost'),'Local Storefront only');assert.ok(process.env.DEMO_CUSTOMER_PASSWORD);assert.ok(processedPath,'Processed PNG path required');
let cookie;
const call=(path,init={})=>fetch(`${origin}${path}`,{...init,headers:{Origin:origin,...(cookie?{Cookie:cookie}:{}),...(init.headers??{})},signal:AbortSignal.timeout(60000)});
const json=(path,body,headers={})=>call(path,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
try{
 const login=await json('/api/auth/login',{email:'demo.user07@example.invalid',password:process.env.DEMO_CUSTOMER_PASSWORD});assert.equal(login.status,200);
 cookie=login.headers.get('set-cookie')?.split(';')[0];assert.ok(cookie);
 // Same synthetic logo the segmentation evaluation used; the processed file is that run's real provider result.
 const original=await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="1200" height="800" fill="#ffffff"/><circle cx="300" cy="400" r="190" fill="#0b2a5b"/><circle cx="300" cy="400" r="90" fill="#ffffff"/><text x="560" y="470" font-family="Arial" font-weight="700" font-size="220" fill="#c9a227">DOA</text></svg>`)).png().toBuffer();
 const processed=readFileSync(processedPath);
 assert.equal((await sharp(processed).metadata()).hasAlpha,true);
 const catalog=await (await call('/api/catalog')).json(),products=(catalog.products??catalog.items??[]).map(p=>p.product_id??p.id).filter(Boolean);
 let rules,method;
 for(const id of products){const r=await call(`/api/designs/workspace?product_id=${id}`);if(r.status!==200)continue;const m=(await r.json()).rules;method=m.methods.find(x=>x.compatible_materials?.some(s=>m.materials.includes(s)));if(m.areas.length&&method){rules=m;break;}}
 assert.ok(rules,'A product with print areas and a compatible method is required');
 const area=rules.areas.find(a=>!method.sides.length||method.sides.includes(a.side));
 const width=Math.min(100,Math.floor(area.width_mm-20)),height=Math.round(width*800/1200*10)/10;
 const start=await json('/api/designs/images',{action:'start',files:[{mime:'image/png',size:original.length},{mime:'image/png',size:processed.length}]});assert.equal(start.status,200);
 const {uploads}=await start.json();
 for(const [i,bytes] of [original,processed].entries()){const put=await fetch(uploads[i].url,{method:'PUT',headers:{'Content-Type':'image/png'},body:bytes,redirect:'error'});assert.ok(put.ok,`upload ${i} failed: ${put.status}`);}
 const placement={asset_id:uploads[1].id,original_asset_id:uploads[0].id,side:area.side,x_mm:10,y_mm:10,width_mm:width,height_mm:height,processing_method:'SubjectSegmentation'};
 const body={product_id:rules.product_id,product_version_id:rules.product_version_id,expected_version:0,configuration:{color:rules.colors[0],material:method.compatible_materials.find(s=>rules.materials.includes(s)),print_method:method.id,placements:[placement]},upload_tickets:uploads.map(u=>u.ticket)};
 const saved=await json('/api/designs',body,{'Idempotency-Key':crypto.randomUUID()});const savedBody=await saved.json();
 assert.equal(saved.status,200,JSON.stringify(savedBody.error??savedBody));
 const reopened=await call(`/api/designs/${savedBody.design_id}?version=${savedBody.version}`),design=(await reopened.json()).design;assert.equal(reopened.status,200);
 const config=design.configuration??design.configuration_json??design.versions?.[0]?.configuration;
 const p=(config?.placements??design.placements??[]).find(x=>x.asset_id===placement.asset_id);
 assert.ok(p,'saved placement not returned');
 assert.equal(p.processing_method,'SubjectSegmentation');assert.equal(p.original_asset_id,placement.original_asset_id);
 for(const k of ['side','x_mm','y_mm','width_mm','height_mm'])assert.equal(p[k],placement[k],k);
 const back=Buffer.from(await (await call(`/api/designs/images/${placement.asset_id}`)).arrayBuffer()),orig=Buffer.from(await (await call(`/api/designs/images/${placement.original_asset_id}`)).arrayBuffer());
 assert.ok(back.equals(processed),'processed artwork bytes changed');assert.ok(orig.equals(original),'original artwork bytes changed');
 console.log(JSON.stringify({status:'PASS',design_id:savedBody.design_id,version:savedBody.version,product:rules.name,placement:p,processed_bytes_equal:true,original_bytes_equal:true}));
}finally{if(cookie)await json('/api/auth/logout',{});}
