import {failure,headers,originFor,readBody} from "@weavelink/auth/server";
import {withAuthConnection} from "@weavelink/auth/catalog-db";
import {readSessionToken,sameOrigin,tokenHash} from "@weavelink/auth/security";
import {uuid} from "../../../../packages/domain/design/model.ts";

// Large-order quote requests on the Sales Pipeline: Sales see their own customers, only the Sales Admin prices.
export async function quoteRequests(request:Request){
  try{
    const token=readSessionToken(request.headers.get("cookie"),"Staff");
    if(!token)return failure(401,"AUTHENTICATION_REQUIRED","Please sign in.");
    let body:Record<string,unknown>={};
    if(request.method==="POST"){
      if(!sameOrigin(request.headers.get("origin"),originFor("Staff")))return failure(403,"ORIGIN_DENIED","This request is not allowed.");
      body=await readBody(request,1024);
      if(typeof body.quote_request_id!=="string"||!uuid.test(body.quote_request_id)||!Number.isSafeInteger(body.total_vnd))return failure(422,"INVALID_PRICE","Enter the total price in VND.");
    }
    const lead=request.method==="GET"?new URL(request.url).searchParams.get("lead"):null;
    if(lead&&!uuid.test(lead))return failure(422,"INVALID_INPUT","Choose a case.");
    return await withAuthConnection(async client=>{
      const result=lead?await client.query("select app_private.sales_quote_history($1,$2::uuid) as result",[tokenHash(token),lead])
        :request.method==="POST"
        ?await client.query("select app_private.staff_price_quote($1,$2,$3) as result",[tokenHash(token),body.quote_request_id,body.total_vnd])
        :await client.query("select app_private.staff_quote_requests($1) as result",[tokenHash(token)]);
      return Response.json(result.rows[0].result,{headers});
    });
  }catch(e){
    const code=(e as {code?:string}).code;
    if(code==="P0002")return failure(404,"NOT_FOUND","Case not found.");
    if(code==="28000")return failure(401,"AUTHENTICATION_REQUIRED","Please sign in.");
    if(code==="42501")return failure(403,"FORBIDDEN","Only the Sales Admin can price a quote.");
    if(code==="22023")return failure(422,"INVALID_PRICE","Enter a price between 100,000 and 9,999,999,999 VND.");
    if(code==="23514")return failure(409,"ALREADY_ORDERED","This quote has already been ordered.");
    return failure(503,"QUOTE_UNAVAILABLE","Quote requests are temporarily unavailable.");
  }
}
