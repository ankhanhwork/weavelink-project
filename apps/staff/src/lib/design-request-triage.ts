import "server-only";
import {headers} from "@weavelink/auth/server";
import {authorized,errorResponse} from "./product-admin.ts";
import {ProductError,uuid} from "./product-input.ts";
export async function triageRequests(request:Request){
  try{
    const p=new URL(request.url).searchParams,page=Number(p.get("page")??1),id=p.get("request_id");
    if([...p.keys()].some(k=>!["page","request_id"].includes(k)||p.getAll(k).length!==1)||!Number.isInteger(page)||page<1||page>10000||(id&&!uuid.test(id)))throw new ProductError(422,"INVALID_FILTER","Choose a valid request or page.");
    return await authorized(request,async(client,actor)=>{
      await client.query("reset role");await client.query("set local role weavelink_design_admin");await client.query("select set_config('app.design_admin',$1,true)",[actor]);
      const total=(await client.query("select count(*)::integer as total from app_private.design_requests where ($1::uuid is null or design_request_id=$1)",[id])).rows[0].total;
      const requests=(await client.query(`select design_request_id as request_id,product_id,requirements,requested_deadline::text,state,version,created_at,
        (select count(*)::integer from app_private.notifications n where n.recipient_user_id=$1 and n.target_route='/admin/design-requests?request_id='||r.design_request_id::text) as committed_notices
        from app_private.design_requests r where ($2::uuid is null or design_request_id=$2) order by created_at desc,design_request_id limit 12 offset $3`,[actor,id,(page-1)*12])).rows;
      return Response.json({requests,total,page,page_size:12},{headers});
    });
  }catch(error){return errorResponse(error);}
}
