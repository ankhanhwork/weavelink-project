import "server-only";
import {headers,originFor,readBody} from "@weavelink/auth/server";
import {sameOrigin} from "@weavelink/auth/security";
import {errorResponse} from "./product-admin.ts";
import {ProductError,uuid} from "./product-input.ts";
import {orderAuthorized} from "./order-operations.ts";
import {DesignError} from "../../../../packages/domain/design/model.ts";
import {batchAction,listBatches} from "../../../../packages/domain/production/batch-store.ts";
import {cancelOrder} from "../../../../packages/domain/orders/cancellation.ts";

// MFG-10 v5.0 S46 Batch console: Sales Admin lists batches and confirms, extends once or cancels them.
function fail(e:unknown){if(e instanceof ProductError)return errorResponse(e);if(e instanceof DesignError)return errorResponse(new ProductError(e.status,e.code,e.message));console.error(e);return errorResponse(new ProductError(500,"INTERNAL_ERROR","Something went wrong. Try again."));}
const admin=(role:string)=>{if(role!=="SalesAdmin")throw new ProductError(403,"FORBIDDEN","Only Sales Admin manages batches.");};

export async function staffBatches(request:Request){try{return await orderAuthorized(request,async(client,_actor,role)=>{admin(role);return Response.json({batches:await listBatches(client)},{headers});});}catch(e){return fail(e);}}

export async function staffBatchAction(request:Request,id:string){try{
 if(!sameOrigin(request.headers.get("origin"),originFor("Staff")))throw new ProductError(403,"ORIGIN_DENIED","This request is not allowed.");
 if(!uuid.test(id))throw new ProductError(404,"NOT_FOUND","Batch not found.");
 const b=await readBody(request) as Record<string,unknown>;
 return await orderAuthorized(request,async(client,actor,role)=>{admin(role);
  const result=await batchAction(client,actor,id,b.action,async orderId=>{
   const o=(await client.query("select order_id,status,version from app_private.orders where order_id=$1 for update",[orderId])).rows[0];
   if(o)await cancelOrder(client,actor,o,"Batch signing window ended without a signed contract.");
  });
  return Response.json(result,{headers});});
}catch(e){return fail(e);}}
