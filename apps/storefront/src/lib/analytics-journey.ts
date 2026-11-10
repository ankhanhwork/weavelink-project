import 'server-only';
import {failure,headers,readBody} from '@weavelink/auth/server';
import {designOwner,designOrigin,designFailure} from './design-server.ts';
import {uuid} from '../../../../packages/domain/design/model.ts';

export async function resumeDesignJourney(request:Request){
 try{return await designOwner(request,async(client,actor)=>{
  if(process.env.ANALYTICS_JOURNEY_TRACKING_ENABLED!=='true')return failure(503,'TRACKING_UNAVAILABLE','Journey tracking is not enabled.');
  const q=new URL(request.url).searchParams,id=q.get('design_id')??q.get('journey_id');
  if(!id||!uuid.test(id)||[...q.keys()].length!==1||![...q.keys()].every(k=>['design_id','journey_id'].includes(k)))return failure(422,'INVALID_DESIGN','Choose one explicit intent or saved design.');
  const saved=(await client.query(q.has('journey_id')?`select journey_id,product_id,template,product_entry_id,origin_design_id,occurred_at from app_private.analytics_journeys where journey_id=$1 and customer_id=$2`:`select j.journey_id,j.product_id,j.template,j.product_entry_id,j.origin_design_id,j.occurred_at
   from app_private.analytics_design_attribution a join app_private.analytics_journeys j using(journey_id)
   join app_private.designs d on d.design_id=a.design_id
   where a.design_id=$1 and j.customer_id=$2 and d.customer_id=$2`,[id,actor])).rows[0];
  return saved?Response.json(saved,{headers}):failure(404,'ATTRIBUTION_UNAVAILABLE','No verified originating intent.');
 });}catch(error){return designFailure(error);}
}

/** Rendered eligible intent only; business milestones are never accepted from the browser. */
export async function recordJourney(request:Request){
 try{
  designOrigin(request);
  return await designOwner(request,async(client,actor)=>{
   if(process.env.ANALYTICS_JOURNEY_TRACKING_ENABLED!=='true')return failure(503,'TRACKING_UNAVAILABLE','Journey tracking is not enabled.');
   if(request.headers.get('x-weavelink-customer')!==actor)return failure(409,'JOURNEY_CONTEXT_CHANGED','The account changed.');
   let b:Record<string,unknown>;try{b=await readBody(request,1024);}catch{return failure(400,'INVALID_JOURNEY','Use a bounded JSON object.');}
   if(Object.keys(b).some(k=>!['journey_id','product_id','template','product_entry_id','origin_design_id'].includes(k))||
    typeof b.journey_id!=='string'||!uuid.test(b.journey_id)||typeof b.product_id!=='string'||!uuid.test(b.product_id)||
    !['self_design','existing_design_checkout'].includes(String(b.template))||
    ['product_entry_id','origin_design_id'].some(k=>b[k]!==undefined&&(typeof b[k]!=='string'||!uuid.test(b[k] as string)))||
    (b.template==='self_design'?b.origin_design_id!==undefined:!b.origin_design_id||b.product_entry_id!==undefined))return failure(422,'INVALID_JOURNEY','Choose a valid explicit intent.');
   if(/bot|crawler|spider/i.test(request.headers.get('user-agent')??''))return new Response(null,{status:204,headers});
   const existing=(await client.query('select journey_id,product_id,template,product_entry_id,origin_design_id,occurred_at from app_private.analytics_journeys where journey_id=$1 and customer_id=$2',[b.journey_id,actor])).rows[0];
   const same=(row:Record<string,unknown>)=>row.product_id===(b.product_id as string).toLowerCase()&&row.template===b.template&&row.product_entry_id===(typeof b.product_entry_id==='string'?b.product_entry_id.toLowerCase():null)&&row.origin_design_id===(typeof b.origin_design_id==='string'?b.origin_design_id.toLowerCase():null);
   if(existing)return same(existing)?Response.json(existing,{headers}):failure(409,'JOURNEY_CONTEXT_CHANGED','This intent belongs to another context.');
   const product=(await client.query("select product_id from app_private.products where product_id=$1 and status='Published'",[b.product_id])).rows[0];
   if(!product)return failure(404,'PRODUCT_UNAVAILABLE','Product unavailable.');
   if(b.product_entry_id&&!(await client.query('select product_entry_id from app_private.analytics_product_entries where product_entry_id=$1 and customer_id=$2 and product_id=$3',[b.product_entry_id,actor,b.product_id])).rows[0])return failure(409,'ATTRIBUTION_UNAVAILABLE','The originating product entry could not be verified.');
   if(b.origin_design_id&&!(await client.query("select design_id from app_private.designs where design_id=$1 and customer_id=$2 and product_id=$3 and status in ('Saved','Delivered')",[b.origin_design_id,actor,b.product_id])).rows[0])return failure(404,'DESIGN_UNAVAILABLE','Owned saved design unavailable.');
   await client.query('insert into app_private.analytics_journeys(journey_id,customer_id,product_id,template,product_entry_id,origin_design_id) values($1,$2,$3,$4,$5,$6) on conflict(journey_id) do nothing',[b.journey_id,actor,b.product_id,b.template,b.product_entry_id??null,b.origin_design_id??null]);
   const saved=(await client.query('select journey_id,product_id,template,product_entry_id,origin_design_id,occurred_at from app_private.analytics_journeys where journey_id=$1 and customer_id=$2',[b.journey_id,actor])).rows[0];
   return saved&&same(saved)?Response.json(saved,{headers}):failure(409,'JOURNEY_CONTEXT_CHANGED','Discard this intent reference.');
  });
 }catch(error){return designFailure(error);}
}
