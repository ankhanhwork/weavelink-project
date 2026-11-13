import 'server-only';
import {headers,failure,readBody} from '@weavelink/auth/server';
import {designOrigin,designOwner,designFailure} from './design-server.ts';
import {uuid} from '../../../../packages/domain/design/model.ts';

/** Called only after S15 is rendered; never by prefetch/server rendering. */
export async function recordProductEntry(request:Request){
 try{
  designOrigin(request);
  return await designOwner(request,async(client,actor)=>{
   if(process.env.ANALYTICS_ENTRY_TRACKING_ENABLED!=='true')return failure(503,'TRACKING_UNAVAILABLE','Product-entry tracking is not enabled.');
   if(request.headers.get('x-weavelink-customer')!==actor)return failure(409,'ENTRY_CONTEXT_CHANGED','The account changed before this interaction was submitted.');
   let body:Record<string,unknown>;
   try{body=await readBody(request,1024);}catch{return failure(400,'INVALID_EVENT','Use a bounded JSON object.');}
   if(Object.keys(body).some(k=>!['product_entry_id','product_id'].includes(k))||typeof body.product_entry_id!=='string'||!uuid.test(body.product_entry_id)||typeof body.product_id!=='string'||!uuid.test(body.product_id))return failure(422,'INVALID_EVENT','Supply a product and navigation-entry UUID only.');
   if(/bot|crawler|spider/i.test(request.headers.get('user-agent')??''))return new Response(null,{status:204,headers});
   const product=(await client.query("select product_id from app_private.products where product_id=$1 and status='Published'",[body.product_id])).rows[0];
   if(!product)return failure(404,'PRODUCT_UNAVAILABLE','Product unavailable.');
   await client.query('insert into app_private.analytics_product_entries(product_entry_id,customer_id,product_id) values($1,$2,$3) on conflict(product_entry_id) do nothing',[body.product_entry_id,actor,body.product_id]);
   const saved=(await client.query('select product_entry_id,product_id,occurred_at from app_private.analytics_product_entries where product_entry_id=$1 and customer_id=$2',[body.product_entry_id,actor])).rows[0];
   if(!saved||saved.product_id!==body.product_id.toLowerCase())return failure(409,'ENTRY_CONTEXT_CHANGED','Discard this navigation reference; do not replay another account or product entry.');
   return Response.json(saved,{headers});
  });
 }catch(error){return designFailure(error);}
}
