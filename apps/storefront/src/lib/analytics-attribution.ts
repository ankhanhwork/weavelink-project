import 'server-only';
import type {PoolClient} from 'pg';
import {uuid} from '../../../../packages/domain/design/model.ts';

/** Optional attribution must not roll back a valid committed design operation. */
export async function attributeFirstDesign(client:PoolClient,actor:string,journey:string|null,designId:string,versionId:string){
 if(process.env.ANALYTICS_JOURNEY_TRACKING_ENABLED!=='true'||!journey||!uuid.test(journey))return;
 await client.query('savepoint analytics_attribution');
 try{
  await client.query(`insert into app_private.analytics_design_attribution(design_id,journey_id,first_version_id)
   select d.design_id,j.journey_id,v.design_version_id from app_private.analytics_journeys j
   join app_private.designs d on d.customer_id=j.customer_id and d.product_id=j.product_id
   join app_private.design_versions v on v.design_id=d.design_id
   where j.journey_id=$1 and j.customer_id=$2 and j.template='self_design' and d.design_id=$3
    and v.design_version_id=$4 and v.version=1 and v.created_at>=j.occurred_at
   on conflict(design_id) do nothing`,[journey,actor,designId,versionId]);
 }catch{await client.query('rollback to savepoint analytics_attribution');}
 finally{await client.query('release savepoint analytics_attribution');}
}
