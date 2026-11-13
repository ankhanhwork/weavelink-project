import test from 'node:test';
import assert from 'node:assert/strict';
import {segmentationLayout,applySubjectMask} from '../packages/domain/design/background.ts';
test('S21 subject mode pads to the nearest supported size without changing aspect ratio',()=>{
 assert.deepEqual(segmentationLayout(2000,1000),{size:'1536x1024',width:1536,height:1024,left:0,top:128,innerWidth:1536,innerHeight:768});
 assert.equal(segmentationLayout(800,900).size,'1024x1024');assert.equal(segmentationLayout(500,1000).size,'1024x1536');
 const l=segmentationLayout(300,300);assert.deepEqual([l.innerWidth,l.innerHeight,l.left,l.top],[1024,1024,0,0]);
 assert.throws(()=>segmentationLayout(5000,5000));assert.throws(()=>segmentationLayout(0,10));
});
test('S21 subject mask changes alpha only and never revives already-transparent pixels',()=>{
 const original=new Uint8ClampedArray([10,20,30,255, 40,50,60,0, 70,80,90,200]);
 const mask=new Uint8ClampedArray([1,1,1,0, 2,2,2,255, 3,3,3,255]);
 assert.deepEqual([...applySubjectMask(original,mask)],[10,20,30,0, 40,50,60,0, 70,80,90,200]);
 assert.throws(()=>applySubjectMask(original,new Uint8ClampedArray(8)));
});
