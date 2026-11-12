import test from 'node:test';
import assert from 'node:assert/strict';
import {linksFor} from '../apps/staff/src/lib/staff-menu.ts';
const hrefs=role=>linksFor(role).map(l=>l.href);
test('staff menu shows each role only its screens (server still authorizes)',()=>{
 assert.deepEqual(hrefs('SalesAdmin'),['/admin/pipeline','/admin/design-requests','/admin/orders','/admin/contracts','/admin/payments','/admin/production-planning','/admin/products','/admin/analytics']);
 assert.deepEqual(hrefs('Sales'),['/consultant/pipeline','/consultant/design-workspace','/admin/orders']);
 assert.deepEqual(hrefs('SystemAdmin'),['/system/staff','/system/configuration','/system/logs']);
 assert.deepEqual(hrefs(null),[]);
});
