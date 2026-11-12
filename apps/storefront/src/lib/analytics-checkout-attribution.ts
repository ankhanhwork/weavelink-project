import 'server-only';
import type {PoolClient} from 'pg';
import {uuid} from '../../../../packages/domain/design/model.ts';
async function optionalLink(client:PoolClient,query:string,args:string[]){
 await client.query('savepoint analytics_checkout_attribution');
 try{await client.query(query,args);}
 catch{await client.query('rollback to savepoint analytics_checkout_attribution');}
 finally{await client.query('release savepoint analytics_checkout_attribution');}
}
export async function attributeQuote(client:PoolClient,actor:string,journey:string|null,quoteId:string){
 if(process.env.ANALYTICS_CHECKOUT_TRACKING_ENABLED!=='true'||!journey||!uuid.test(journey))return;
 await optionalLink(client,`insert into app_private.analytics_quote_attribution(quote_id,journey_id)
  select q.quote_id,c.journey_id from app_private.order_quotes q join app_private.analytics_checkouts c on c.design_id=q.design_id
  join app_private.analytics_journeys j using(journey_id)
  where q.quote_id=$1 and c.journey_id=$2 and q.customer_id=$3 and j.customer_id=$3 and q.quote_purpose='Initial' and q.created_at>=c.occurred_at
  on conflict(quote_id) do nothing`,[quoteId,journey,actor]);
}
// An MFG-10 production-terms choice submits an explicit replacement quote (replaces_quote_id); the journey stays
// linked through that recorded replacement, never through customer/design matching.
export async function attributeOrder(client:PoolClient,actor:string,quoteId:string,orderId:string){
 if(process.env.ANALYTICS_CHECKOUT_TRACKING_ENABLED!=='true')return;
 await optionalLink(client,`insert into app_private.analytics_order_attribution(order_id,journey_id,quote_id)
  select o.order_id,a.journey_id,a.quote_id from app_private.order_quotes q
  join app_private.analytics_quote_attribution a on a.quote_id=q.quote_id or a.quote_id=q.replaces_quote_id
  join app_private.orders o on o.customer_id=q.customer_id and o.design_id=q.design_id and o.design_version_id=q.design_version_id
  where q.quote_id=$1 and o.order_id=$2 and o.customer_id=$3 and q.consumed_at is not null and o.created_at>=q.created_at
  order by a.quote_id=q.quote_id desc limit 1
  on conflict(order_id) do nothing`,[quoteId,orderId,actor]);
}
