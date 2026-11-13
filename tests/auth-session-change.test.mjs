import test from 'node:test';
import assert from 'node:assert/strict';
import {notifySessionChange} from '../packages/auth/src/session-change.ts';

test('restricted cross-tab messaging cannot interrupt successful authentication',t=>{
 const events=[];
 globalThis.window={dispatchEvent:event=>events.push(event.type)};
 t.after(()=>{delete globalThis.window;});
 t.mock.property(globalThis,'BroadcastChannel',class{constructor(){throw new Error('Unavailable');}});
 assert.doesNotThrow(notifySessionChange);
 assert.deepEqual(events,['weavelink-session-changed']);
});

test('session broadcasts contain no identity and close even if sending fails',t=>{
 globalThis.window={dispatchEvent(){}};
 t.after(()=>{delete globalThis.window;});
 let closed=false;
 t.mock.property(globalThis,'BroadcastChannel',class{
  constructor(name){assert.equal(name,'weavelink-session');}
  postMessage(message){assert.equal(message,'changed');throw new Error('Unavailable');}
  close(){closed=true;}
 });
 assert.doesNotThrow(notifySessionChange);
 assert.equal(closed,true);
});
