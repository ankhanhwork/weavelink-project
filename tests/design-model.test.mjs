import {test} from "node:test";
import assert from "node:assert/strict";
import {configuration,validateConfiguration,shortcut,fits} from "../packages/domain/design/model.ts";
import {removeSolidBackground} from "../packages/domain/design/background.ts";
import {artworkMime} from "../packages/domain/design/image-type.ts";
import {safeReturnTo} from "../packages/auth/src/security.ts";
const method=crypto.randomUUID(),asset=crypto.randomUUID(),product=crypto.randomUUID();
const area={size:"M",side:"Front",width_mm:300,height_mm:400,origin_x_mm:0,origin_y_mm:0};
const p={asset_id:asset,side:"Front",x_mm:0,y_mm:0,width_mm:70,height_mm:90,processing_method:"Original"};
const rules={product_id:product,product_version_id:crypto.randomUUID(),version:1,name:"Synthetic",colors:["Black"],materials:["Cotton"],methods:[{id:method,name:"Direct print",compatible_materials:["Cotton"],incompatible_materials:[],sides:["Front"]}],sizes:["M","S"],areas:[area,{...area,size:"S",width_mm:60}],templates:[]};
const c={color:"Black",material:"Cotton",print_method:method,placements:[p]};
test("S20 rejects forged authority, size/zoom/rotation, duplicate/unsafe coordinates and sixth artwork",()=>{
 assert.deepEqual(configuration(c),c);
 for(const field of ["customer_id","size","zoom","photo","source_design_request_id"])assert.throws(()=>configuration({...c,[field]:"forged"}));
 for(const value of [NaN,Infinity,-1])assert.throws(()=>configuration({...c,placements:[{...p,x_mm:value}]}));
 assert.throws(()=>configuration({...c,placements:[{...p,rotation:90}]}));
 assert.throws(()=>configuration({...c,placements:[p,p]}));
 assert.throws(()=>configuration({...c,placements:Array.from({length:6},()=>({...p,asset_id:crypto.randomUUID()}))}));
 assert.throws(()=>configuration({...c,placements:[{...p,width_mm:0}]}));
});
test("MFG-04 compatibility, every S30 size and print bounds remain authoritative",()=>{
 validateConfiguration(c,rules); // Size is deliberately absent from the design.
 validateConfiguration(c,rules,["M"]);
 assert.throws(()=>validateConfiguration(c,rules,["M","S"]),{code:"OUTSIDE_PRINT_AREA"});
 assert.throws(()=>validateConfiguration(c,rules,["XXL"]),{code:"UNSUPPORTED_SIZE"});
 assert.throws(()=>validateConfiguration(c,rules,[]));
 assert.throws(()=>validateConfiguration({...c,color:"White"},rules),{code:"INCOMPATIBLE_OPTIONS"});
 assert.throws(()=>validateConfiguration({...c,placements:[{...p,side:"Back"}]},rules),{code:"UNSUPPORTED_SIDE"});
 assert.throws(()=>validateConfiguration(c,{...rules,methods:[{...rules.methods[0],compatible_materials:null}]}),{code:"INCOMPATIBLE_PRINT_METHOD"});
 assert.throws(()=>validateConfiguration(c,{...rules,methods:[{...rules.methods[0],incompatible_materials:["Cotton"]}]}));
 assert.ok(fits({...p,x_mm:230,y_mm:310},area));
 assert.ok(!fits({...p,x_mm:230.01,y_mm:310},area));
});
test("Wearer-relative chest shortcuts preserve aspect ratio, 70/90 limits and physical bounds",()=>{
 for(const a of [area,{...area,width_mm:30,height_mm:20}])for(const position of ["Left chest","Right chest","Centre"]){
  const width=Math.min(20,a.width_mm,a.height_mm*.5),source={...p,width_mm:width,height_mm:width*2};const result=shortcut(source,a,position);
  assert.ok(fits(result,a));assert.equal(result.width_mm/result.height_mm,.5);
  if(position!=="Centre"){assert.ok(result.width_mm<=70);assert.ok(result.height_mm<=90);}
 }
 assert.ok(shortcut(p,area,"Left chest").x_mm>shortcut(p,area,"Right chest").x_mm);
 const chest=shortcut({...p,width_mm:100,height_mm:60},area,"Centre chest");assert.equal(chest.width_mm,100);assert.ok(Math.abs(chest.x_mm-(area.width_mm-100)/2)<1e-9);assert.ok(Math.abs(chest.y_mm-Math.min(area.height_mm*.2,area.height_mm-60))<1e-9);
 const big={...p,width_mm:120,height_mm:100},kept=shortcut(big,area,"Left chest",true);
 assert.equal(kept.width_mm,120);assert.equal(kept.height_mm,100);assert.ok(fits(kept,area));
});
test("S21 removes connected border pixels but preserves matching disconnected interior colour and source bytes",()=>{
 const input=new Uint8ClampedArray(5*5*4).fill(255);
 for(let y=1;y<4;y++)for(let x=1;x<4;x++){const i=(y*5+x)*4;input[i]=input[i+1]=input[i+2]=0;}
 const centre=(2*5+2)*4;input[centre]=input[centre+1]=input[centre+2]=255;
 const before=new Uint8ClampedArray(input),out=removeSolidBackground(input,5,5);
 assert.equal(out[3],0);assert.equal(out[centre+3],255);assert.equal(out[(1*5+1)*4+3],255);
 assert.deepEqual(input,before);
 const transparent=new Uint8ClampedArray([0,0,0,0,255,255,255,255]);
 assert.deepEqual(removeSolidBackground(transparent,2,1),transparent);
 for(const tolerance of [4,101,NaN,35.5])assert.throws(()=>removeSolidBackground(input,5,5,tolerance));
 assert.throws(()=>removeSolidBackground(input,4,5));
});
test("Customer login returns to the exact allowlisted workspace without open redirects",()=>{
 const path=`/designs/new?${new URLSearchParams({product_id:product,return_to:`/products/${product}?q=polo`})}`;
 assert.equal(safeReturnTo(path,"Customer"),path);
 const picked=`${path}&${new URLSearchParams({material:"Cá sấu",color:"Navy"})}`;
 assert.equal(safeReturnTo(picked,"Customer"),picked);
 assert.equal(safeReturnTo(`${path}&color=${"x".repeat(121)}`,"Customer"),"/catalog");
 assert.equal(safeReturnTo(`/designs?tab=saved&page=2&product_id=${product}`,"Customer"),`/designs?tab=saved&page=2&product_id=${product}`);
 for(const path of ["/designs?tab=requested","/designs?tab=saved&page=2&page_size=10","/designs?tab=saved&status=Ready"])assert.equal(safeReturnTo(path,"Customer"),path);
 for(const value of ["/designs?tab=private","/designs?page=0","/designs?page=10001","/designs?status=Draft","/designs?page_size=13","/designs?tab=requested&page_size=10","/designs?status=Saved","/designs?return_to=//evil.invalid"])assert.equal(safeReturnTo(value,"Customer"),"/catalog");
 for(const path of [`/designs/new?product_id=${product}&return_to=https://evil.invalid`,`/designs/new?product_id=${product}&role=Admin`,`/designs/new?product_id=${product}&product_id=${product}`,"/designs/new?product_id=bad"])assert.equal(safeReturnTo(path,"Customer"),"/catalog");
});
test("Customer login preserves only a valid saved artwork removal link",()=>{
 const workspace=`/designs/new?product_id=${product}&design_id=${product}`;
 const removal=`&dialog=remove-background&asset_id=${product}`;
 assert.equal(safeReturnTo(workspace+removal+"&mode=design","Customer"),workspace+removal+"&mode=design");
 for(const invalid of [workspace+removal+"&mode=try-on",workspace+"&dialog=remove-background",workspace+`&asset_id=${product}`,workspace+removal+"&asset_id=bad",`/designs/new?product_id=${product}`+removal]){
  assert.equal(safeReturnTo(invalid,"Customer"),"/catalog");
 }
});
test("Local preview checks actual PNG/JPEG/WebP headers before browser decoding",()=>{
 assert.equal(artworkMime(new Uint8Array([137,80,78,71,13,10,26,10])),"image/png");
 assert.equal(artworkMime(new Uint8Array([255,216,255])),"image/jpeg");
 assert.equal(artworkMime(new TextEncoder().encode("RIFF0000WEBP")),"image/webp");
 assert.equal(artworkMime(new TextEncoder().encode("<svg></svg>")),null);
 assert.equal(artworkMime(new Uint8Array()),null);
});
test("Processed artwork retains a distinct original and raw artwork cannot forge processed lineage",()=>{
 const processed={...p,asset_id:crypto.randomUUID(),original_asset_id:p.asset_id,processing_method:"SolidBackgroundRemoval"};
 assert.equal(configuration({...c,placements:[processed]}).placements[0].original_asset_id,p.asset_id);
 assert.throws(()=>configuration({...c,placements:[{...processed,original_asset_id:undefined}]}),{code:"INVALID_ORIGINAL"});
 assert.throws(()=>configuration({...c,placements:[{...processed,original_asset_id:processed.asset_id}]}),{code:"INVALID_ORIGINAL"});
 assert.throws(()=>configuration({...c,placements:[{...p,original_asset_id:crypto.randomUUID()}]}),{code:"INVALID_ORIGINAL"});
});
