import 'server-only';
import {failure,headers,readBody} from '@weavelink/auth/server';
import {designOwner,designOrigin,designFailure} from './design-server.ts';
import {uuid} from '../../../../packages/domain/design/model.ts';
export async function recordCheckout(request:Request){
 try{
  designOrigin(request);
  return await designOwner(request,async(client,actor)=>{
   if(process.env.ANALYTICS_CHECKOUT_TRACKING_ENABLED!=='true')return failure(503,'TRACKING_UNAVAILABLE','Checkout tracking is not enabled.');
   if(request.headers.get('x-weavelink-customer')!==actor)return failure(409,'JOURNEY_CONTEXT_CHANGED','The account changed.');
   let b:Record<string,unknown>;try{b=await readBody(request,1024);}catch{return failure(400,'INVALID_CHECKOUT','Use a bounded JSON object.');}
   if(Object.keys(b).some(k=>!['journey_id','design_id'].includes(k))||typeof b.journey_id!=='string'||!uuid.test(b.journey_id)||typeof b.design_id!=='string'||!uuid.test(b.design_id))return failure(422,'INVALID_CHECKOUT','Supply the explicit intent and saved design.');
   const valid=(await client.query(`select j.journey_id from app_private.analytics_journeys j
    join app_private.designs d on d.customer_id=j.customer_id and d.product_id=j.product_id
    join app_private.design_versions v on v.design_id=d.design_id and v.version=d.current_version
    join app_private.products p on p.product_id=d.product_id join app_private.product_versions pv on pv.product_id=p.product_id and pv.version=p.current_version
    where j.journey_id=$1 and d.design_id=$2 and j.customer_id=$3 and d.status in ('Saved','Delivered')
     and v.review_state='Approved' and p.status='Published' and (v.source<>'CustomerUploaded' or v.product_version_id=pv.product_version_id)
     and ((j.template='existing_design_checkout' and j.origin_design_id=d.design_id) or
      (j.template='self_design' and exists(select 1 from app_private.analytics_design_attribution a where a.design_id=d.design_id and a.journey_id=j.journey_id)))`,[b.journey_id,b.design_id,actor])).rows[0];
   if(!valid)return failure(409,'ATTRIBUTION_UNAVAILABLE','No verified checkout continuation for this saved design.');
   await client.query('insert into app_private.analytics_checkouts(journey_id,design_id) values($1,$2) on conflict(journey_id) do nothing',[b.journey_id,b.design_id]);
   const saved=(await client.query('select journey_id,design_id,occurred_at from app_private.analytics_checkouts where journey_id=$1',[b.journey_id])).rows[0];
   return saved?.design_id===(b.design_id as string).toLowerCase()?Response.json(saved,{headers}):failure(409,'JOURNEY_CONTEXT_CHANGED','This intent belongs to another checkout.');
  });
 }catch(error){return designFailure(error);}
}
