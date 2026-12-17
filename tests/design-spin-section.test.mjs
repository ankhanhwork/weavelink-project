import test from 'node:test';
import assert from 'node:assert/strict';
import {sectionStrips} from '../packages/domain/design/spin.js';

// A round body of radius 100 px on every row, turn axis at x=360, camera far away.
const M=180,radii=new Uint16Array(720*M).fill(400),section={camera_distance:1e6,axis:360,angles:M,radii};
const base={side:'front',placement:{x:100,y:0,w:100,h:50},area:{w:300,h:400},frame:{top:100},front:{top:100,torso:200},chestMm:200,printTopMm:50,section};

test('a centred front print faces the camera and sits on the axis', ()=>{
  const s=sectionStrips({...base,angle:0}),left=Math.min(...s.map(t=>t.dx)),right=Math.max(...s.map(t=>t.dx+t.dw));
  assert.ok(s.length>0);assert.ok(Math.abs((left+right)/2-360)<=2);
});
test('a front print is hidden when the back faces the camera', ()=>{
  assert.equal(sectionStrips({...base,angle:180}).length,0);
});
test('a back print shows when the back faces the camera', ()=>{
  assert.ok(sectionStrips({...base,side:'back',angle:180}).length>0);
});
