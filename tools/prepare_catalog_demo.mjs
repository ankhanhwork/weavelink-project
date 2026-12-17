import assert from "node:assert/strict";
import sharp from "sharp";

// Fixed classroom content, not factory claims; existing canonical products are never edited.
const bases=[
 ["TEE","5c164018-f3c8-5a17-a8ac-71770c0d0e75","Thun","Đồng phục","Áo thun cổ tròn","Cổ tròn"],
 ["POLO","35f37346-e794-57d5-b077-84d35fa8d11f","Polo","Đồng phục","Áo polo doanh nghiệp","Có cổ"],
 ["SHIRT","3236c429-4b10-5647-8a55-fe5e58b006db","Sơ mi","Đồng phục","Sơ mi công sở","Dài tay"],
 ["JACKET","afb1181f-8897-577d-8367-b38fec1ecf5f","Khoác","Đồng phục","Áo khoác đồng phục","Áo khoác"],
 ["WORK","21124a4c-1e1c-5a53-80f4-33ce5433da2b","Bảo hộ","Đồ bảo hộ lao động","Áo bảo hộ lao động","Áo dài tay"],
 ["PANTS","9e12d36c-6b54-50ce-8027-da4c3687353c","Bảo hộ","Đồ bảo hộ lao động","Quần bảo hộ lao động","Quần dài"]
];
const cotton="100% cotton",mix="65/35 cotton-polyester",poly="Polyester chống nhăn",kaki="Vải kaki bảo hộ",reflect="Vải phản quang";
const uniform=[[cotton],[mix],[poly],[cotton,mix],[cotton,poly],[mix,poly],[cotton,mix,poly],[cotton]];
const work=[[kaki],[reflect],[kaki,reflect],[cotton,kaki],[mix,kaki],[poly,kaki],[cotton,mix],[kaki]];
const fixtures=bases.flatMap((base,index)=>(index<4?uniform:work).map((materials,variant)=>({base,index,variant,materials,sku:`WL-${base[0]}-${101+variant}`}))).slice(0,47);
const skus=new Set(fixtures.map(f=>f.sku));
assert.equal(fixtures.length,47);assert.equal(new Set(fixtures.map(f=>f.sku)).size,47);assert.equal(new Set(fixtures.map(f=>f.base[3])).size,2);
function illustration(index){
 const pants='<path d="M95 65H205L215 350H160L150 180L140 350H85Z"/>';
 const short='<path d="M105 60L65 85L40 140L82 165L100 130V350H200V130L218 165L260 140L235 85L195 60L175 75H125Z"/>';
 const long='<path d="M105 60L65 85L25 265L75 280L100 160V350H200V160L225 280L275 265L235 85L195 60L175 75H125Z"/>';
 const detail=index===1||index===2?'<path d="M125 65L150 100L175 65M150 100V345" fill="none"/>':index===3?'<path d="M150 75V345M105 250H130M170 250H195" fill="none"/>':index===4?'<path d="M102 180H198M102 210H198" stroke="#edb600" stroke-width="10"/>':'';
 return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400" viewBox="0 0 300 400"><rect width="300" height="400" fill="#f2f5fa"/><g fill="#c9d5e4" stroke="#15345f" stroke-width="3" stroke-linejoin="round">${index===5?pants:index<2?short:long}${detail}</g><text x="150" y="385" text-anchor="middle" font-family="Arial" font-size="14" fill="#15345f">2D ILLUSTRATION</text></svg>`)).png().toBuffer();
}
for(let i=0;i<bases.length;i++){const bytes=await illustration(i);assert.ok(bytes.length<10485760);}
if(process.argv.length===2){console.log(JSON.stringify({new_products:47,branches:[...new Set(fixtures.map(f=>f.base[3]))],uniform_categories:bases.slice(0,4).map(b=>b[2]),illustrations:6,existing_products_modified:0,apply:"Run with --apply after reviewing this fixed synthetic content."}));process.exit(0);}
assert.deepEqual(process.argv.slice(2),["--apply"]);
process.loadEnvFile(new URL("../.env",import.meta.url));const origin=process.env.STAFF_ORIGIN;
assert.ok(["localhost","127.0.0.1"].includes(new URL(origin).hostname));assert.equal(process.env.SUPABASE_STORAGE_URL,"https://teuzimpjbapkmovepmlc.supabase.co");
let cookie="";
const send=(path,body)=>fetch(`${origin}${path}`,{method:body?"POST":"GET",headers:{Origin:origin,"Content-Type":"application/json",...(cookie?{Cookie:cookie}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(25000)});
const read=async r=>{const b=await r.json();assert.equal(r.status,200,b.error?.code??"Unexpected response");return b;};
try{
 const signed=await send("/api/auth/login",{email:"demo.user01@example.invalid",password:process.env.DEMO_STAFF_PASSWORD});assert.equal(signed.status,200);cookie=signed.headers.get("set-cookie").split(";")[0];
 const config=(await read(await send("/api/admin/products/config"))).choices;
 const existing=(await read(await send("/api/admin/products?q=WL-&page_size=100"))).products.filter(p=>skus.has(p.sku));
 let created=0;
 for(let index=0;index<bases.length;index++){
  const group=fixtures.filter(f=>f.index===index),base=bases[index];
  const pending=group.filter(f=>!existing.some(p=>p.sku===f.sku));if(!pending.length){console.log(`${base[0]}: already present`);continue;}
  const model=await read(await send(`/api/admin/products/${base[1]}`));
  const previous=existing.find(p=>group.some(f=>f.sku===p.sku));let image;
  if(previous)image=(await read(await send(`/api/admin/products/${previous.product_id}`))).product.image_asset_ids[0];
  else{
   const bytes=await illustration(index),upload=(await read(await send("/api/admin/products/images",{action:"start",files:[{mime:"image/png",size:bytes.length}]}))).uploads[0];
   assert.equal(new URL(upload.url).origin,process.env.SUPABASE_STORAGE_URL);
   const transfer=await fetch(upload.url,{method:"PUT",headers:{"Content-Type":"image/png","x-upsert":"false"},body:new Uint8Array(bytes),signal:AbortSignal.timeout(20000)});assert.ok(transfer.ok);
   image=(await read(await send("/api/admin/products/images",{action:"finish",tickets:[upload.ticket]}))).images[0].id;
  }
  for(const f of pending){
   const capacity=f.variant===7?500:10000,price=model.product.base_unit_price_vnd+f.variant*5000;
   const materials=f.materials.map(label=>{const m=config.materials.find(m=>m.label===label);assert.ok(m,label);return {material_profile_id:m.id,option_surcharge_vnd:0};});
   const calibrated=model.product.template_ids.length>0;
   const product={...model.product,sku:f.sku,name:`${base[4]} · Mẫu ${f.variant+1}`,category:base[2],branch:base[3],sub_type:base[5],
    description:`${base[4]} may theo đơn, in hoặc thêu logo doanh nghiệp. Giá tham khảo theo bậc số lượng. Thông số vật liệu lấy từ hồ sơ vật liệu đã cấu hình.${index>=4?" Sản phẩm không kèm chứng nhận bảo hộ.":""}`,
    keywords:index<4?"đồng phục may theo đơn":"bảo hộ lao động",base_unit_price_vnd:price,min_order_quantity:f.variant===7?20:10,max_units_per_order:capacity,materials,image_asset_ids:[image],
    tiers:[{quantity_from:1,quantity_to:49,unit_price_vnd:price},{quantity_from:50,quantity_to:199,unit_price_vnd:price-20000},{quantity_from:200,quantity_to:capacity,unit_price_vnd:price-40000}],
    ...(!calibrated?{areas:[],template_ids:[],options:[]}:{} )};
   const result=await read(await send("/api/admin/products",{key:crypto.randomUUID(),action:"publish",product}));assert.equal(result.status,"Published");created++;
  }
  console.log(`${base[0]}: ${pending.length} Published demo products added`);
 }
 const final=(await read(await send("/api/admin/products?q=WL-&page_size=100"))).products.filter(p=>skus.has(p.sku));assert.equal(final.length,47);assert.ok(final.every(p=>p.status==="Published"));console.log(JSON.stringify({created,total_demo_products:final.length,original_products_modified:0,n8n_calls:0}));
}finally{if(cookie)await send("/api/auth/logout",{});}
