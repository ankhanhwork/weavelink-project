import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {login} from "../packages/auth/src/http.ts";
import {readSessionToken,tokenHash} from "../packages/auth/src/security.ts";
import {acceptDesignFee,readRequest,reviewSharedDesign} from "../apps/storefront/src/lib/design-requests.ts";
import {gallery,readDesign} from "../apps/storefront/src/lib/design-server.ts";
import {requestOrderQuote,createOrder} from "../apps/storefront/src/lib/orders.ts";
import {assessDesignRequest} from "../apps/staff/src/lib/design-request-triage.ts";
import {designWorkspace} from "../apps/staff/src/lib/design-workspace.ts";
import {salesPipeline} from "../apps/staff/src/lib/sales-pipeline.ts";
import {supabaseCa} from "../packages/auth/src/supabase-ca.ts";

process.loadEnvFile(new URL("../.env",import.meta.url));
const require=createRequire(new URL("../packages/auth/package.json",import.meta.url)),{Pool}=require("pg");
const url=new URL(process.env.DATABASE_URL);
assert.match(decodeURIComponent(url.username),/^weavelink_web(?:\.[a-z]+)?$/);
if(url.hostname.endsWith(".pooler.supabase.com")&&url.port==="5432")url.port="6543";
for(const key of ["sslmode","sslcert","sslkey","sslrootcert"])url.searchParams.delete(key);
const pool=new Pool({connectionString:url.toString(),ssl:{rejectUnauthorized:true,ca:supabaseCa},max:1,connectionTimeoutMillis:5000,statement_timeout:10000});
const client=await pool.connect(),original=Pool.prototype.connect;
let lastDbError;
try{
  await client.query("begin");
  Pool.prototype.connect=async()=>({async query(sql,args){
    if(sql==="begin"){await client.query("reset role");return client.query("savepoint r5_api");}
    if(sql==="commit"){await client.query("set constraints all immediate");await client.query("set constraints all deferred");return client.query("release savepoint r5_api");}
    if(sql==="rollback")return client.query("rollback to savepoint r5_api");
    try{return await client.query(sql,args);}catch(error){lastDbError={sql:sql.slice(0,140),code:error.code,message:error.message};throw error;}
  },release(){}});
  const storefront=process.env.STOREFRONT_ORIGIN,staff=process.env.STAFF_ORIGIN;
  assert.ok(storefront&&staff&&process.env.DEMO_CUSTOMER_PASSWORD&&process.env.DEMO_STAFF_PASSWORD,"Local synthetic app configuration is required.");
  const send=(origin,path,body,cookie,key,headers={})=>new Request(`${origin}${path}`,{method:body?"POST":"GET",headers:{Origin:origin,Cookie:cookie??"","Content-Type":"application/json",...(key?{"Idempotency-Key":key}:{}),...headers},...(body?{body:JSON.stringify(body)}:{})});
  const customerLogin=await login(send(storefront,"/api/auth/login",{email:"demo.user07@example.invalid",password:process.env.DEMO_CUSTOMER_PASSWORD}),"Customer");
  const staffLogin=await login(send(staff,"/api/auth/login",{email:"demo.user01@example.invalid",password:process.env.DEMO_STAFF_PASSWORD}),"Staff");
  assert.equal(customerLogin.status,200,"Synthetic Customer login failed.");assert.equal(staffLogin.status,200,"Synthetic Sales Admin login failed.");
  const customerCookie=customerLogin.headers.get("set-cookie")?.split(";")[0],staffCookie=staffLogin.headers.get("set-cookie")?.split(";")[0];
  assert.ok(customerCookie&&staffCookie,"Login did not return session cookies.");
  const customer=(await client.query("select user_id from app_private.resolve_session($1,'Customer')",[tokenHash(readSessionToken(customerCookie,"Customer"))])).rows[0];
  const staffActor=(await client.query("select user_id from app_private.resolve_session($1,'Staff')",[tokenHash(readSessionToken(staffCookie,"Staff"))])).rows[0];
  assert.ok(customer?.user_id&&staffActor?.user_id,"Session did not resolve to a synthetic actor.");

  await client.query("reset role");await client.query("set local role weavelink_design_admin");await client.query("select set_config('app.design_admin',$1,true)",[staffActor.user_id]);
  const request=(await client.query("select design_request_id,product_id,product_version_id,version from app_private.design_requests where customer_id=$1 and state='Submitted' order by created_at desc limit 1",[customer.user_id])).rows[0];
  assert.ok(request,"No Submitted synthetic design request is available.");
  await client.query("reset role");await client.query("set local role weavelink_auth");
  const list=await salesPipeline(send(staff,"/api/sales/pipeline",undefined,staffCookie));assert.equal(list.status,200);const listBody=await list.json();
  assert.ok(listBody.sales?.length,"No active synthetic Sales user is available.");
  assert.ok(listBody.customers?.some(row=>row.user_id===customer.user_id),"Customer is not available for a new lead.");
  const create=await salesPipeline(send(staff,"/api/sales/pipeline",{action:"create",customer_id:customer.user_id},staffCookie,crypto.randomUUID()));assert.equal(create.status,200);const lead=await create.json();
  const classify=await salesPipeline(send(staff,"/api/sales/pipeline",{action:"classify",consultation_id:lead.consultation_id,expected_version:1,customer_model:"BusinessBuyer"},staffCookie,crypto.randomUUID()));assert.equal(classify.status,200);
  const assign=await salesPipeline(send(staff,"/api/sales/pipeline",{action:"assign",consultation_id:lead.consultation_id,expected_version:2,sales_user_id:listBody.sales[0].user_id},staffCookie,crypto.randomUUID()));assert.equal(assign.status,200);

  const staffToken=readSessionToken(staffCookie,"Staff"),importAsset=crypto.randomUUID(),adjustmentAsset=crypto.randomUUID(),nextAdjustmentAsset=crypto.randomUUID();
  await client.query("reset role");await client.query("set local role weavelink_auth");
  await client.query("select app_private.register_staff_design_assets($1,$2::jsonb)",[tokenHash(staffToken),JSON.stringify([importAsset,adjustmentAsset,nextAdjustmentAsset].map(id=>({id,mime:"PNG",size:128,key:`design-images/${id}.png`})))]);
  await client.query("reset role");await client.query("set local role weavelink_catalog");
  const material=(await client.query("select product_material_id from app_private.product_materials where product_version_id=$1 order by material_label_snapshot limit 1",[request.product_version_id])).rows[0];
  const method=(await client.query("select print_method_id from app_private.product_options where product_version_id=$1 and option_type='PrintSide' and option_value='Front' and print_method_id is not null limit 1",[request.product_version_id])).rows[0];
  const geometry=(await client.query("select max(origin_x_mm) x,max(origin_y_mm) y,min(width_mm) w,min(height_mm) h from app_private.print_areas where product_version_id=$1 and side='Front'",[request.product_version_id])).rows[0];
  assert.ok(geometry.w>geometry.x&&geometry.h>geometry.y&&material&&method,"Request product lacks import options or usable geometry.");
  const width=Math.min(10,Number(geometry.w)-Number(geometry.x)),height=Math.min(10,Number(geometry.h)-Number(geometry.y));
  const imported=await designWorkspace(send(staff,"/api/consultant/design-workspace",{action:"import",lead_id:lead.consultation_id,product_version_id:request.product_version_id,material_id:material.product_material_id,print_method_id:method.print_method_id,channel:"Zalo",asset_id:importAsset,side:"Front",x:Number(geometry.x),y:Number(geometry.y),width,height},staffCookie,crypto.randomUUID()));assert.equal(imported.status,200,`${JSON.stringify(await imported.clone().json())}; db=${JSON.stringify(lastDbError)}`);const importDesign=await imported.json();assert.equal(importDesign.source,"CustomerProvidedImport");
  const confirmed=await designWorkspace(send(staff,"/api/consultant/design-workspace",{action:"confirm_import",lead_id:lead.consultation_id,design_id:importDesign.design_id,design_version_id:importDesign.design_version_id,expected_version:1,channel:"Email",confirmed_at:new Date(Date.now()-60000).toISOString(),note:"Customer confirmed original artwork"},staffCookie,crypto.randomUUID()));assert.equal(confirmed.status,200,`${JSON.stringify(await confirmed.clone().json())}; db=${JSON.stringify(lastDbError)}`);assert.equal((await confirmed.json()).status,"Saved");
  const savedGallery=await gallery(send(storefront,"/api/designs?tab=saved",undefined,customerCookie));assert.equal(savedGallery.status,200,`${JSON.stringify(await savedGallery.clone().json())}; db=${JSON.stringify(lastDbError)}`);assert.ok((await savedGallery.json()).designs.some(item=>item.design_id===importDesign.design_id),"Confirmed customer artwork is missing from the Saved gallery.");
  const adjusted=await designWorkspace(send(staff,"/api/consultant/design-workspace",{action:"technical_adjustment",lead_id:lead.consultation_id,design_id:importDesign.design_id,expected_version:1,asset_id:adjustmentAsset,side:"Front",x:Number(geometry.x),y:Number(geometry.y),width,height,note:"Production-safe alignment adjustment"},staffCookie,crypto.randomUUID()));assert.equal(adjusted.status,200,`${JSON.stringify(await adjusted.clone().json())}; db=${JSON.stringify(lastDbError)}`);const adjustmentDraft=await adjusted.json();assert.equal(adjustmentDraft.source,"DonyTechnicalAdjustment");
  const sharedAdjustment=await designWorkspace(send(staff,"/api/consultant/design-workspace",{action:"share_adjustment",lead_id:lead.consultation_id,design_id:importDesign.design_id,expected_version:1},staffCookie,crypto.randomUUID()));assert.equal(sharedAdjustment.status,200,`${JSON.stringify(await sharedAdjustment.clone().json())}; db=${JSON.stringify(lastDbError)}`);
  let customerDesign=await readDesign(send(storefront,`/api/designs/${importDesign.design_id}`,undefined,customerCookie),importDesign.design_id);assert.equal(customerDesign.status,200,`${JSON.stringify(await customerDesign.clone().json())}; db=${JSON.stringify(lastDbError)}`);let customerDesignBody=await customerDesign.json();assert.equal(customerDesignBody.design.design_version_id,adjustmentDraft.design_version_id);
  const revision=await reviewSharedDesign(send(storefront,`/api/designs/${importDesign.design_id}/review`,{action:"revision",expected_version:adjustmentDraft.version,feedback:{change_request_text:"Please move the artwork slightly toward the center."}},customerCookie,crypto.randomUUID()),importDesign.design_id);assert.equal(revision.status,200,`${JSON.stringify(await revision.clone().json())}; db=${JSON.stringify(lastDbError)}`);
  customerDesign=await readDesign(send(storefront,`/api/designs/${importDesign.design_id}`,undefined,customerCookie),importDesign.design_id);assert.equal(customerDesign.status,200);customerDesignBody=await customerDesign.json();const revisionVersion=customerDesignBody.versions.find(v=>v.version===adjustmentDraft.version);assert.equal(revisionVersion.feedback.change_request_text,"Please move the artwork slightly toward the center.");
  const staffWorkspace=await designWorkspace(send(staff,`/api/consultant/design-workspace?design_id=${importDesign.design_id}`,undefined,staffCookie));assert.equal(staffWorkspace.status,200,`${JSON.stringify(await staffWorkspace.clone().json())}; db=${JSON.stringify(lastDbError)}`);const staffWorkspaceBody=await staffWorkspace.json();assert.ok(staffWorkspaceBody.collaboration.some(c=>c.design_version_id===adjustmentDraft.design_version_id&&c.feedback?.decision==="RevisionRequested"));
  const staffReply=await designWorkspace(send(staff,"/api/consultant/design-workspace",{action:"reply",design_version_id:adjustmentDraft.design_version_id,expected_version:adjustmentDraft.version,reply_text:"We will center the artwork in the next adjustment."},staffCookie,crypto.randomUUID()));assert.equal(staffReply.status,200,`${JSON.stringify(await staffReply.clone().json())}; db=${JSON.stringify(lastDbError)}`);
  customerDesign=await readDesign(send(storefront,`/api/designs/${importDesign.design_id}`,undefined,customerCookie),importDesign.design_id);assert.equal(customerDesign.status,200);customerDesignBody=await customerDesign.json();assert.equal(customerDesignBody.versions.find(v=>v.version===adjustmentDraft.version).replies[0].reply_text,"We will center the artwork in the next adjustment.");
  const nextAdjustment=await designWorkspace(send(staff,"/api/consultant/design-workspace",{action:"technical_adjustment",lead_id:lead.consultation_id,design_id:importDesign.design_id,expected_version:adjustmentDraft.version,asset_id:nextAdjustmentAsset,side:"Front",x:Number(geometry.x),y:Number(geometry.y),width,height,note:"Center artwork as requested by customer"},staffCookie,crypto.randomUUID()));assert.equal(nextAdjustment.status,200,`${JSON.stringify(await nextAdjustment.clone().json())}; db=${JSON.stringify(lastDbError)}`);const nextDraft=await nextAdjustment.json();assert.equal(nextDraft.version,adjustmentDraft.version+1);
  const sharedNext=await designWorkspace(send(staff,"/api/consultant/design-workspace",{action:"share_adjustment",lead_id:lead.consultation_id,design_id:importDesign.design_id,expected_version:adjustmentDraft.version},staffCookie,crypto.randomUUID()));assert.equal(sharedNext.status,200,`${JSON.stringify(await sharedNext.clone().json())}; db=${JSON.stringify(lastDbError)}`);
  const nextApproval=await reviewSharedDesign(send(storefront,`/api/designs/${importDesign.design_id}/review`,{action:"approve",expected_version:nextDraft.version},customerCookie,crypto.randomUUID()),importDesign.design_id);assert.equal(nextApproval.status,200,`${JSON.stringify(await nextApproval.clone().json())}; db=${JSON.stringify(lastDbError)}`);

  const review=await assessDesignRequest(send(staff,"/api/admin/design-requests",{action:"review",expected_version:request.version},staffCookie,crypto.randomUUID(),{"x-design-request-id":request.design_request_id}));assert.equal(review.status,200,`${JSON.stringify(await review.clone().json())}; db=${JSON.stringify(lastDbError)}`);const reviewed=await review.json();
  const proposed=await assessDesignRequest(send(staff,"/api/admin/design-requests",{action:"assess",expected_version:reviewed.version,complexity:"Complex",rationale:"Rollback-only end-to-end verification.",fee_vnd:300000},staffCookie,crypto.randomUUID(),{"x-design-request-id":request.design_request_id}));assert.equal(proposed.status,200,`${JSON.stringify(await proposed.clone().json())}; db=${JSON.stringify(lastDbError)}`);const feeProposal=await proposed.json();assert.equal(feeProposal.state,"FeeProposed");assert.equal(Number(feeProposal.fee_vnd),300000);
  const accepted=await acceptDesignFee(send(storefront,`/api/design-requests/${request.design_request_id}/accept-fee`,{expected_version:feeProposal.version},customerCookie,crypto.randomUUID()),request.design_request_id);assert.equal(accepted.status,200,`${JSON.stringify(await accepted.clone().json())}; db=${JSON.stringify(lastDbError)}`);const assigned=await accepted.json();assert.equal(assigned.state,"Assigned");

  const assetId=crypto.randomUUID();
  await client.query("reset role");await client.query("set local role weavelink_auth");
  await client.query("select app_private.register_staff_design_assets($1,$2::jsonb)",[tokenHash(staffToken),JSON.stringify([{id:assetId,mime:"PNG",size:128,key:`design-images/${assetId}.png`}])]);
  await client.query("reset role");await client.query("set local role weavelink_catalog");
  const sizes=(await client.query("select size_label,display_order from app_private.product_sizes where product_version_id=$1 order by display_order",[request.product_version_id])).rows;
  const tier=(await client.query("select min_order_quantity,max_units_per_order from app_private.product_versions where product_version_id=$1",[request.product_version_id])).rows[0];
  assert.ok(sizes.length&&geometry.w>geometry.x&&geometry.h>geometry.y,"Request product has no usable size/print geometry.");
  assert.ok((await client.query("select 1 from app_private.product_options where product_version_id=$1 and print_method_id is not null limit 1",[request.product_version_id])).rowCount,"Request product has no print method configuration.");
  const draft=await designWorkspace(send(staff,"/api/consultant/design-workspace",{action:"create_version",lead_id:lead.consultation_id,request_id:request.design_request_id,expected_version:0,asset_id:assetId,side:"Front",x:Number(geometry.x),y:Number(geometry.y),width,height,note:"Rollback-only fee checkout proof"},staffCookie,crypto.randomUUID()));assert.equal(draft.status,200,`${JSON.stringify(await draft.clone().json())}; db=${JSON.stringify(lastDbError)}`);const design=await draft.json();
  const shared=await designWorkspace(send(staff,"/api/consultant/design-workspace",{action:"share",request_id:request.design_request_id,design_id:design.design_id,expected_version:1},staffCookie,crypto.randomUUID()));assert.equal(shared.status,200);
  const customerView=await readRequest(send(storefront,`/api/design-requests/${request.design_request_id}`,undefined,customerCookie),request.design_request_id);assert.equal(customerView.status,200);
  const approved=await reviewSharedDesign(send(storefront,`/api/design-requests/${request.design_request_id}/review`,{action:"approve",expected_version:1},customerCookie,crypto.randomUUID()),request.design_request_id);assert.equal(approved.status,200);

  await client.query("reset role");await client.query("set local role weavelink_catalog");
  const quantity=Number(tier.min_order_quantity);assert.ok(quantity>0&&quantity<=Number(tier.max_units_per_order));
  const quantities=Object.fromEntries(sizes.map((size,index)=>[size.size_label,index===0?quantity:0]));
  const quoteInput={design_id:design.design_id,recipient_name:"Synthetic R5 Recipient",phone:"+8400000000",address_line:"Rollback Test Street 1",ward:"Phường Sài Gòn",province:"Thành phố Hồ Chí Minh",country:"VN",contact_phone:"0900000000",contact_email:"buyer@example.com",signer_position:"Director",size_quantities:quantities,buyer_type:"BusinessBuyer",buyer_legal_name:"Synthetic R5 Test Company",buyer_tax_id:"TEST-R5-ROLLBACK",billing_address:"Rollback Test Billing Address"};
  const quoted=await requestOrderQuote(send(storefront,"/api/orders/quote",quoteInput,customerCookie,crypto.randomUUID()));assert.equal(quoted.status,201);const quote=await quoted.json();assert.equal(Number(quote.design_fee_vnd),300000,"Checkout quote did not carry the accepted fee.");
  const orderKey=crypto.randomUUID(),submitted=await createOrder(send(storefront,"/api/orders",{quote_id:quote.quote_id},customerCookie,orderKey));assert.equal(submitted.status,201);const order=await submitted.json();
  const replay=await createOrder(send(storefront,"/api/orders",{quote_id:quote.quote_id},customerCookie,orderKey));assert.equal(replay.status,200);assert.equal((await replay.json()).order_id,order.order_id,"Idempotent replay created another order.");
  await client.query("reset role");await client.query("set local role weavelink_orders");await client.query("select set_config('app.order_actor',$1,true)",[customer.user_id]);
  const snapshot=(await client.query("select order_id,design_fee_vnd,total_vnd from app_private.orders where order_id=$1 and customer_id=$2",[order.order_id,customer.user_id])).rows[0];
  assert.ok(snapshot,"Created order was not visible to its Customer.");assert.equal(Number(snapshot.design_fee_vnd),300000);
  await client.query("reset role");await client.query("set local role weavelink_design");await client.query("select set_config('app.design_customer',$1,true)",[customer.user_id]);
  assert.equal((await client.query("select fee_order_id from app_private.design_requests where design_request_id=$1 and customer_id=$2",[request.design_request_id,customer.user_id])).rows[0].fee_order_id,order.order_id);
  await client.query("rollback");
  console.log(JSON.stringify({check:"R5 S29/S26 and fee-to-order API/DB",lead_assignment:true,customer_provided_import:true,recorded_source_confirmation:true,technical_adjustment:true,adjustment_shared:true,customer_revision:true,staff_reply:true,next_adjustment_shared:true,customer_approval:true,complex_fee_proposal:true,customer_fee_acceptance:true,quote_fee_vnd:300000,order_fee_vnd:Number(snapshot.design_fee_vnd),idempotent_replay:true,scope:"all application DB writes rolled back; synthetic asset metadata only, no Storage upload"}));
}finally{
  Pool.prototype.connect=original;
  await client.query("rollback").catch(()=>{});client.release();await pool.end();
}
