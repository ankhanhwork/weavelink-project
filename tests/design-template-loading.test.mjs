import test from "node:test";
import assert from "node:assert/strict";

test("template reads deduplicate, defer people until S23 and allow explicit retry after failure",async t=>{
  const pending=[];
  const previous=globalThis.Image;t.after(()=>{globalThis.Image=previous;});
  globalThis.Image=class {
    set src(value){if(value)pending.push(this);this.url=value;}
  };
  const {loadTemplates}=await import("../apps/storefront/src/lib/design-preview/render.js?loading");
  const first=loadTemplates();assert.equal(loadTemplates(),first);assert.equal(pending.length,1);
  assert.match(pending[0].url,/polo-views/);pending[0].onload();await first;
  const people=loadTemplates(true);assert.equal(pending.length,2);assert.match(pending[1].url,/people/);
  pending[1].onerror();await assert.rejects(people,/Template read failed/);
  const retry=loadTemplates(true);assert.equal(pending.length,3);pending[2].onload();await retry;
});

test("a stalled image read times out without retaining event handlers",async t=>{
  let image;
  const previous=globalThis.Image;t.after(()=>{globalThis.Image=previous;});
  globalThis.Image=class {constructor(){image=this;}set src(value){this.url=value;}};
  t.mock.timers.enable({apis:["setTimeout"]});
  const {imageFrom}=await import("../apps/storefront/src/lib/design-preview/render.js?timeout");
  const read=assert.rejects(imageFrom("/synthetic-template.png"),/Template read failed/);
  t.mock.timers.tick(30000);await read;
  assert.equal(image.onload,null);assert.equal(image.onerror,null);assert.equal(image.url,"");
});
