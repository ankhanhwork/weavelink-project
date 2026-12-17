import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../apps/storefront/src/lib/orders.ts',import.meta.url),'utf8');
const options=source.slice(source.indexOf('export async function orderOptions'),source.indexOf('export async function requestOrderQuote'));
test('order form reads design requests only through the design role, because the order role has no access',()=>{
 const [orderRole,designRole]=options.split('designOwner(');
 assert.doesNotMatch(orderRole,/app_private\.design_requests/);
 assert.match(designRole,/app_private\.design_requests where customer_id=\$1/);
});
test('reorder is offered only for a design version the order form accepts',()=>{
 const eligible=/status in\('Saved','Delivered'\) and v\.review_state='Approved'/,detail=source.slice(source.indexOf('export async function readOrder('),source.indexOf('export async function requestSigningChallenge'));
 for(const query of [options,detail]){assert.match(query,eligible);assert.match(query,/orderable_product_version\(v\.design_version_id\)/);}
});
test('order form prefill comes only from the signed-in Customer latest order',()=>{
 assert.match(options,/from app_private\.orders o where o\.customer_id=\$2 order by o\.created_at desc limit 1\) last_order_details/);
});
