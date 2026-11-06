// Browser layout fixture only: preload before Next start on 127.0.0.1:3205.
// No real credentials, database, Storage or AI are used by this process.
import {createRequire} from "node:module";
import {scryptSync} from "node:crypto";
const require=createRequire(import.meta.url),{Pool}=require("pg");
Object.assign(process.env,{DATABASE_URL:"postgresql://weavelink_web:synthetic@db.example.invalid/postgres",STOREFRONT_ORIGIN:"http://127.0.0.1:3205",MFG04_AI_URL:"",MFG04_AI_SECRET:"",SUPABASE_STORAGE_URL:"",SUPABASE_STORAGE_SECRET:"",NEXT_TELEMETRY_DISABLED:"1"});
const actor="f5000000-0000-4000-8000-000000000001",product="f5000000-0000-4000-8000-000000000002",pv="f5000000-0000-4000-8000-000000000003",method="f5000000-0000-4000-8000-000000000004",design="f5000000-0000-4000-8000-000000000005",version="f5000000-0000-4000-8000-000000000006";
const salt=Buffer.alloc(16,1),hash=scryptSync("synthetic-preview-only",salt,64,{N:32768,r:8,p:3,maxmem:67108864});
const options={color:"Navy",material:"100% cotton",print_method:method};
Pool.prototype.connect=async()=>({async query(sql,args){
 if(sql.includes("reserve_login_attempt"))return {rows:[{allowed:true}]};
 if(sql.includes("password_hash"))return {rows:args[0]==="design.preview@example.invalid"?[{user_id:actor,password_hash:`scrypt$32768$8$3$${salt.toString("hex")}$${hash.toString("hex")}`,active:true,closed_at:null,verified_at:new Date(),customer_capability:true}]:[]};
 if(sql.includes("resolve_session"))return {rows:[{user_id:actor,capability:"Customer"}]};
 if(sql.includes("for share of p"))return {rows:[{product_id:product,product_version_id:pv,version:1,name:"Synthetic UI fixture · cotton polo"}]};
 if(sql.includes("as colors"))return {rows:[{colors:["Navy","White"],materials:["100% cotton","65/35 cotton-polyester"],methods:[{id:method,name:"Direct print",compatible_materials:["100% cotton","65/35 cotton-polyester"],incompatible_materials:[],sides:["Front","Back"]}],sizes:["S","M"],areas:["Front","Back"].flatMap(side=>["S","M"].map(size=>({side,size,width_mm:300,height_mm:400,origin_x_mm:0,origin_y_mm:0}))),templates:[]}]};
 if(sql.includes("count(*)"))return {rows:[{total:1}]};
 if(sql.includes("p.name,v.configuration_json"))return {rows:[{design_id:design,product_id:product,name:"Synthetic UI fixture · cotton polo",status:"Saved",current_version:2,updated_at:"2026-10-31T08:00:00Z",design_version_id:version,product_version_id:pv,configuration_json:options,print_method_name:"Direct print"}]};
 if(sql.includes("d.design_id,d.product_id,d.current_version"))return {rows:[{design_id:design,product_id:product,current_version:2,status:"Saved",source_design_request_id:null,design_version_id:version,product_version_id:pv,configuration_json:options,version:2}]};
 if(sql.includes("select design_version_id,version,product_version_id"))return {rows:[{design_version_id:version,version:2,product_version_id:pv,created_at:"2026-10-31T08:00:00Z"}]};
 return {rows:[]};
},release(){}});
console.log("Synthetic UI fixture only: http://127.0.0.1:3205/designs/new?product_id="+product);
