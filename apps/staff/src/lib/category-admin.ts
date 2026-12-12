import "server-only";
import type {PoolClient} from "pg";
import {sameOrigin} from "@weavelink/auth/security";
import {failure,headers,originFor,readBody} from "@weavelink/auth/server";
import {authorized,errorResponse} from "./product-admin.ts";
import {ProductError} from "./product-input.ts";
import {categoryInput,type CategoryInput} from "./category-input.ts";

// MFG-04 5.6.1: the category tree (level 1 categories and their sub-categories) managed by Sales Admin.
async function tree(client:PoolClient){
  return {
    categories:(await client.query(`select c.code,c.parent_code,c.name_vi,c.name_en,c.sort_order,c.compare_group,c.price_key,
      (select count(*)::int from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version where p.status<>'Archived' and v.subcategory_code=c.code) as products
      from app_private.catalog_categories c order by c.parent_code nulls first,c.sort_order,c.code`)).rows,
    compare_groups:(await client.query("select code,name_vi,name_en from app_private.compare_groups order by sort_order")).rows,
  };
}
export async function categoryList(request:Request){
  try{return await authorized(request,async client=>Response.json(await tree(client),{headers}));}catch(error){return errorResponse(error);}
}
export async function saveCategory(request:Request){
  try{
    if(!sameOrigin(request.headers.get("origin"),originFor("Staff")))return failure(403,"ORIGIN_DENIED","This request is not allowed.");
    return await authorized(request,async client=>{
      let body:unknown;try{body=await readBody(request,8192);}catch{throw new ProductError(400,"INVALID_REQUEST","Use valid JSON up to 8 KiB.");}
      const c:CategoryInput=categoryInput(body);
      const parent=c.parent_code?(await client.query("select parent_code from app_private.catalog_categories where code=$1",[c.parent_code])).rows[0]:null;
      if(c.parent_code&&(!parent||parent.parent_code!==null))throw new ProductError(422,"INVALID_CATEGORY","Choose a top-level category as the parent.",{parent_code:"Choose a top-level category."});
      if(c.compare_group&&!(await client.query("select 1 from app_private.compare_groups where code=$1",[c.compare_group])).rowCount)throw new ProductError(422,"INVALID_CATEGORY","Choose a configured compare group.",{compare_group:"Choose a configured compare group."});
      if(c.action==="create"){
        const done=await client.query(`insert into app_private.catalog_categories(code,parent_code,name_vi,name_en,sort_order,compare_group,price_key) values($1,$2,$3,$4,$5,$6,$7) on conflict(code) do nothing returning code`,[c.code,c.parent_code,c.name_vi,c.name_en,c.sort_order,c.compare_group,c.price_key]);
        if(!done.rowCount)throw new ProductError(409,"DUPLICATE_CATEGORY","This code already exists. Choose another code.",{code:"Code already used."});
      }else{
        // The parent never changes after creation, so a level stays a level; the stored parent decides whether a compare group is required.
        const current=(await client.query("select parent_code from app_private.catalog_categories where code=$1 for update",[c.code])).rows[0];
        if(!current)throw new ProductError(404,"CATEGORY_NOT_FOUND","Category not found.");
        if((current.parent_code===null)!==(c.compare_group===null))throw new ProductError(422,"INVALID_CATEGORY",current.parent_code?"A sub-category needs a compare group.":"A top-level category has no compare group.",{compare_group:"Check the compare group."});
        await client.query("update app_private.catalog_categories set name_vi=$2,name_en=$3,sort_order=$4,compare_group=$5,price_key=$6 where code=$1",[c.code,c.name_vi,c.name_en,c.sort_order,c.compare_group,c.price_key]);
      }
      return Response.json(await tree(client),{headers});
    });
  }catch(error){return errorResponse(error);}
}
