import test from 'node:test';
import assert from 'node:assert/strict';
import {imageSize,logoDpi,neededWidth,sameShape} from '../packages/domain/design/print-quality.ts';

const bytes=(head,size=40)=>{const b=new Uint8Array(size);b.set(head);return b;};
test('reads PNG, JPEG and WebP sizes from the header',()=>{
  assert.deepEqual(imageSize(bytes([0x89,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,4,176,0,0,2,88])),{width:1200,height:600});
  assert.deepEqual(imageSize(bytes([0xff,0xd8,0xff,0xe0,0,4,0,0,0xff,0xc0,0,11,8,1,104,2,88])),{width:600,height:360});
  assert.deepEqual(imageSize(bytes([82,73,70,70,0,0,0,0,87,69,66,80,86,80,56,88,10,0,0,0,0,0,0,0,0x57,2,0,0x67,1,0])),{width:600,height:360});
  assert.equal(imageSize(bytes([1,2,3])),null);
});
test('uses the largest print of a logo and asks for enough pixels',()=>{
  const prints=[{asset_id:'a',side:'Front',width_mm:90,height_mm:54},{asset_id:'a',side:'Back',width_mm:250,height_mm:150}];
  assert.equal(logoDpi({width:600,height:360},prints),61);
  assert.equal(neededWidth({width:600,height:360},prints),1476);
  assert.equal(sameShape({width:600,height:360},{width:1500,height:900}),true);
  assert.equal(sameShape({width:600,height:360},{width:900,height:900}),false);
});
