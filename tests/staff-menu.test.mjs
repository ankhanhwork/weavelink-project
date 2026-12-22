import test from 'node:test';
import assert from 'node:assert/strict';
import {groupsFor,linksFor} from '../apps/staff/src/lib/staff-menu.ts';
import {staffViMessages} from '../apps/staff/src/app/staff-vi-messages.ts';
const hrefs=role=>linksFor(role).map(l=>l.href);
test('staff menu shows each role only its screens (server still authorizes)',()=>{
 assert.deepEqual(hrefs('SalesAdmin'),['/admin/pipeline','/admin/production-planning','/admin/customers','/admin/contracts','/admin/products','/admin/analytics']);
 assert.deepEqual(hrefs('Sales'),['/consultant/pipeline','/consultant/customers','/consultant/contracts','/consultant/products']);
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
 assert.deepEqual(groups.map(group=>group.short),["S.Ad","Sales","Sys.Ad"]);
 for(const group of groups)assert.deepEqual(group.links.map(link=>link.href),hrefs(group.role));
 assert.deepEqual(groupsFor(["Sales"]).map(group=>group.label),["Sales"]);
 assert.deepEqual(groupsFor([]),[]);
});

test("Pipeline stages and order sections have Vietnamese wording",()=>{
 for(const [en,vi] of [
  ["Sample & Contract","Mẫu và hợp đồng"],
  ["Move to Sample & Contract","Chuyển sang Mẫu và hợp đồng"],
  ["Closed Won","Chốt thành công"],
  ["Contract & deposit","Hợp đồng và đặt cọc"],
  ["Orders without a lead","Đơn chưa liên kết hồ sơ bán hàng"],
 ]){
  assert.equal(staffViMessages[en],vi);
 }
});
