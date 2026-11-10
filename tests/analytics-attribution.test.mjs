import test from 'node:test';
import assert from 'node:assert/strict';
import {attributeFirstDesign} from '../apps/storefront/src/lib/analytics-attribution.ts';
const id='00000000-0000-4000-8000-000000000001';
test('optional design attribution cannot poison the business transaction',async()=>{
 process.env.ANALYTICS_JOURNEY_TRACKING_ENABLED='true';const calls=[];
 const client={async query(sql){calls.push(sql);if(sql.startsWith('insert'))throw Error('analytics unavailable');}};
 await assert.doesNotReject(()=>attributeFirstDesign(client,id,id,id,id));
 assert.equal(calls[0],'savepoint analytics_attribution');assert.equal(calls.at(-2),'rollback to savepoint analytics_attribution');assert.equal(calls.at(-1),'release savepoint analytics_attribution');
});
test('attribution binds only first owned same-product versions and never overwrites an origin',async()=>{
 const calls=[];await attributeFirstDesign({async query(sql,args){calls.push({sql,args});}},id,id,id,id);
 const write=calls.find(c=>c.sql.startsWith('insert'));assert.match(write.sql,/v.version=1/);assert.match(write.sql,/d.customer_id=j.customer_id and d.product_id=j.product_id/);assert.match(write.sql,/on conflict\(design_id\) do nothing/);assert.match(write.sql,/v.created_at>=j.occurred_at/);
});
test('disabled tracking or invalid reference issues no attribution query',async()=>{
 const client={async query(){assert.fail('unexpected query');}};
 process.env.ANALYTICS_JOURNEY_TRACKING_ENABLED='false';await attributeFirstDesign(client,id,id,id,id);
 process.env.ANALYTICS_JOURNEY_TRACKING_ENABLED='true';await attributeFirstDesign(client,id,'invalid',id,id);await attributeFirstDesign(client,id,null,id,id);
});
