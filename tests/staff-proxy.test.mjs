import {test} from "node:test";
import assert from "node:assert/strict";
import {proxy} from "../apps/staff/src/proxy.ts";
const visit=(path,cookie)=>proxy(new Request(`https://staff.example.invalid${path}`,{headers:cookie?{cookie}:{}}));
test("A signed-out visitor goes to Staff sign-in and keeps the page they asked for",()=>{
 const r=visit("/admin/pipeline?view=list");
 assert.equal(r.status,307);
 const to=new URL(r.headers.get("location"));assert.equal(to.pathname,"/staff/login");assert.equal(to.searchParams.get("return_to"),"/admin/pipeline?view=list");
 assert.equal(visit("/consultant/pipeline","__Host-weavelink_staff=short").status,307);
});
test("A Staff session cookie lets the page check the session itself",()=>{
 assert.equal(visit("/admin/pipeline",`__Host-weavelink_staff=${"a".repeat(64)}`),undefined);
});
