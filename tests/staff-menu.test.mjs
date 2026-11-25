import test from 'node:test';
import assert from 'node:assert/strict';
import {groupsFor,linksFor} from '../apps/staff/src/lib/staff-menu.ts';
const hrefs=role=>linksFor(role).map(l=>l.href);
test('staff menu shows each role only its screens (server still authorizes)',()=>{
 assert.deepEqual(hrefs('SalesAdmin'),['/admin/pipeline','/admin/design-requests','/admin/orders','/admin/contracts','/admin/payments','/admin/production-planning','/admin/products','/admin/analytics']);
 assert.deepEqual(hrefs('Sales'),['/consultant/pipeline','/consultant/design-workspace','/admin/orders']);
 assert.deepEqual(hrefs('SystemAdmin'),['/system/staff','/system/customers','/system/configuration','/system/logs']);
 assert.deepEqual(hrefs(null),[]);
});

test("simultaneous Staff grants show the union of their menus once",()=>{
 const roles=["Sales","SalesAdmin","SystemAdmin"];
 assert.deepEqual([...new Set(roles.flatMap(hrefs))].sort(),hrefs(roles).sort());
 assert.deepEqual([...new Set([...hrefs("Sales"),...hrefs("SystemAdmin")])].sort(),hrefs(["Sales","SystemAdmin"]).sort());
});

test("the expanded sidebar groups each role with all of its own links",()=>{
 const groups=groupsFor(["SystemAdmin","Sales","SalesAdmin"]);
 assert.deepEqual(groups.map(group=>group.label),["Sales Admin","Sales","System Admin"]);
 for(const group of groups)assert.deepEqual(group.links.map(link=>link.href),hrefs(group.role));
 assert.deepEqual(groupsFor(["Sales"]).map(group=>group.label),["Sales"]);
 assert.deepEqual(groupsFor([]),[]);
});
