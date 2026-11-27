import test from "node:test";
import assert from "node:assert/strict";

test("template reads deduplicate, defer people until S23 and allow explicit retry after failure",async t=>{
  const pending=[];
  const previous=globalThis.Image;t.after(()=>{globalThis.Image=previous;});
  globalThis.Image=class {
    set src(value){if(value)pending.push(this);this.url=value;}
  };
  const {loadTemplates}=await import("../apps/storefront/src/lib/design-preview/render.js?loading");
  // The synthetic sheet loads once; calibrated photos load once per URL (S22 P1 step 3).
  const first=loadTemplates();loadTemplates();assert.equal(pending.length,1);assert.match(pending[0].url,/polo-views/);pending[0].onload();await first;
  const set={front:{url:"/api/catalog/images/front"},back:{url:"/api/catalog/images/back"}};
  const photos=loadTemplates(false,set);loadTemplates(false,set);assert.equal(pending.length,3);pending[1].onload();pending[2].onload();await photos;
  const people=loadTemplates(true);assert.equal(pending.length,4);assert.match(pending[3].url,/people/);
  pending[3].onerror();await assert.rejects(people,/Template read failed/);
  const retry=loadTemplates(true);assert.equal(pending.length,5);pending[4].onload();await retry;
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

test("preview bitmap resizing bounds memory, preserves aspect ratio and closes full-resolution intermediates",async t=>{
  const previous=globalThis.createImageBitmap;t.after(()=>{globalThis.createImageBitmap=previous;});
  const {decodeArtwork}=await import("../apps/storefront/src/lib/design-preview/render.js");
  let fail=false,closed=0,options;
  const original={width:4000,height:2000,close(){closed++;}},small={width:512,height:256};
  globalThis.createImageBitmap=async(input,resize)=>{if(!resize)return original;options=resize;if(fail)throw new Error("Decoder unavailable");return small;};
  assert.equal(await decodeArtwork(new Blob()),small);
  assert.deepEqual(options,{resizeWidth:1024,resizeHeight:512,resizeQuality:"high"});assert.equal(closed,1);
  fail=true;await assert.rejects(decodeArtwork(new Blob()),/Decoder unavailable/);assert.equal(closed,2);
  original.width=256;original.height=128;
  assert.equal(await decodeArtwork(new Blob()),original);assert.equal(closed,2);
});
