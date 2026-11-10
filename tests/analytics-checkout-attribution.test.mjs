import test from 'node:test';
import assert from 'node:assert/strict';
import {attributeQuote,attributeOrder} from '../apps/storefront/src/lib/analytics-checkout-attribution.ts';
const id='00000000-0000-4000-8000-000000000001';
test('quote attribution needs a valid explicit intent and remains disabled by default',async()=>{
 delete process.env.ANALYTICS_CHECKOUT_TRACKING_ENABLED;const client={async query(){assert.fail('unexpected SQL');}};
 await attributeQuote(client,id,id,id);await attributeOrder(client,id,id,id);
 process.env.ANALYTICS_CHECKOUT_TRACKING_ENABLED='true';await attributeQuote(client,id,null,id);await attributeQuote(client,id,'invalid',id);
});
test('quote and order links cannot relabel another actor, design or prior origin',async()=>{
 process.env.ANALYTICS_CHECKOUT_TRACKING_ENABLED='true';const calls=[];const client={async query(sql,args){calls.push({sql,args});}};
 await attributeQuote(client,id,id,id);await attributeOrder(client,id,id,id);
 const [quote,order]=calls.filter(c=>c.sql.startsWith('insert'));assert.match(quote.sql,/q.customer_id=\$3 and j.customer_id=\$3/);assert.match(quote.sql,/q.created_at>=c.occurred_at/);assert.match(quote.sql,/q.quote_purpose='Initial'/);assert.match(quote.sql,/on conflict\(quote_id\) do nothing/);
 assert.match(order.sql,/o.design_version_id=q.design_version_id/);assert.match(order.sql,/q.consumed_at is not null/);assert.match(order.sql,/on conflict\(order_id\) do nothing/);
});
test('analytics write failures leave business transactions usable',async()=>{
 process.env.ANALYTICS_CHECKOUT_TRACKING_ENABLED='true';
 for(const operation of [client=>attributeQuote(client,id,id,id),client=>attributeOrder(client,id,id,id)]){
  const calls=[];await assert.doesNotReject(()=>operation({async query(sql){calls.push(sql);if(sql.startsWith('insert'))throw Error('missing analytics table');}}));
  assert.equal(calls.at(-2),'rollback to savepoint analytics_checkout_attribution');assert.equal(calls.at(-1),'release savepoint analytics_checkout_attribution');
 }
});
