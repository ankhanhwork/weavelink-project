import test from 'node:test';
import assert from 'node:assert/strict';
import {trackProductEntry} from '../apps/storefront/src/lib/product-entry-client.ts';
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const session=(actor='customer-a')=>Response.json({capability:'Customer',user_id:actor});
function setup(t){
 const win=new EventTarget(),doc=new EventTarget();
 win.history={state:{router:'preserved'},replaceState(value){this.state=value;}};doc.visibilityState='visible';
 globalThis.window=win;globalThis.document=doc;
 t.after(()=>{delete globalThis.window;delete globalThis.document;});
 t.mock.property(globalThis,'BroadcastChannel',undefined);
 return {win,doc,focus:()=>win.dispatchEvent(new Event('focus'))};
}
test('reload/back preserve navigation identity; transient session failure cannot inflate entries',async t=>{
 const {win,focus}=setup(t);let fail=false;const posts=[];
 t.mock.method(globalThis,'fetch',async(url,options)=>{if(url==='/api/auth/session?optional=1')return fail?new Response(null,{status:503}):session();posts.push(JSON.parse(options.body));return Response.json({});});
 let stop=trackProductEntry('product');await tick();const id=posts[0].product_entry_id;
 fail=true;focus();await tick();assert.equal(win.history.state.weavelinkProductEntry.id,id);
 fail=false;stop();stop=trackProductEntry('product');await tick();focus();await tick();
 assert.ok(posts.every(p=>p.product_entry_id===id));assert.equal(win.history.state.router,'preserved');
 win.history.replaceState({router:'new-navigation'});focus();await tick();assert.notEqual(posts.at(-1).product_entry_id,id);stop();
});
test('late unauthorized responses cannot clear a newer account/navigation pointer',async t=>{
 const {win,focus}=setup(t);let resolveOld,calls=0;const posts=[];
 t.mock.method(globalThis,'fetch',async(url,options)=>{if(url==='/api/auth/session?optional=1'){calls++;return calls===1?new Promise(resolve=>{resolveOld=resolve;}):session('customer-b');}posts.push(JSON.parse(options.body));return Response.json({});});
 const stop=trackProductEntry('product');focus();await tick();const id=posts[0].product_entry_id;
 resolveOld(new Response(null,{status:401}));await tick();assert.equal(win.history.state.weavelinkProductEntry.id,id);assert.equal(win.history.state.weavelinkProductEntry.actor,'customer-b');stop();
});
test('logout aborts pending posts and clears only the tracking pointer',async t=>{
 const {win}=setup(t);let resolvePost,signal;
 t.mock.method(globalThis,'fetch',async(url,options)=>url==='/api/auth/session?optional=1'?session():new Promise(resolve=>{resolvePost=resolve;signal=options.signal;}));
 const stop=trackProductEntry('product');await tick();win.dispatchEvent(new Event('weavelink-session-changed'));
 assert.equal(signal.aborted,true);assert.deepEqual(win.history.state,{router:'preserved'});resolvePost(Response.json({}));await tick();assert.equal(win.history.state.weavelinkProductEntry,undefined);stop();
});
test('hidden, guest and unmounted pages do not post behavioral events',async t=>{
 const {win,doc,focus}=setup(t);let calls=0;
 t.mock.method(globalThis,'fetch',async()=>{calls++;return new Response(null,{status:401});});
 doc.visibilityState='hidden';const stop=trackProductEntry('product');await tick();assert.equal(calls,0);
 doc.visibilityState='visible';doc.dispatchEvent(new Event('visibilitychange'));await tick();assert.equal(calls,1);assert.equal(win.history.state.weavelinkProductEntry,undefined);
 stop();focus();await tick();assert.equal(calls,1);
});
