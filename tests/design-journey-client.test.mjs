import test from 'node:test';
import assert from 'node:assert/strict';
import {trackDesignJourney,currentDesignJourney,currentCheckoutJourney} from '../apps/storefront/src/lib/design-journey-client.ts';
const id='00000000-0000-4000-8000-000000000001',product='00000000-0000-4000-8000-000000000002';
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function setup(t,query=''){
 const win=new EventTarget(),doc=new EventTarget();doc.visibilityState='visible';
 const location={href:`http://localhost:3000/designs/new?product_id=${product}${query}`,get search(){return new URL(this.href).search;}};
 const history={state:{router:true},replaceState(value,title,url){this.state=value;if(url)location.href=String(url);}};
 Object.assign(globalThis,{window:win,document:doc,history,location});win.history=history;
 t.mock.property(globalThis,'BroadcastChannel',undefined);
 t.after(()=>{for(const k of ['window','document','history','location'])delete globalThis[k];});
 return {win,history,location};
}
function mockApi(t,{resume=true}={}){
 const calls=[];t.mock.method(globalThis,'fetch',async(url,options)=>{
  if(url==='/api/auth/session')return Response.json({user_id:'customer-a',capability:'Customer'});
  calls.push({url,options});
  if(options.method==='POST'){const b=JSON.parse(options.body);return Response.json({...b,journey_id:b.journey_id});}
  return resume?Response.json({journey_id:new URL(url,'http://localhost').searchParams.get('journey_id')??id,product_id:product,template:'self_design'}):new Response(null,{status:404});
 });return calls;
}
test('rendered new workspace carries only explicit product entry and resumes the same URL intent',async t=>{
 const {history,location}=setup(t,`&product_entry_id=${id}`),calls=mockApi(t);
 let stop=trackDesignJourney(product);await tick();const created=JSON.parse(calls[0].options.body);
 assert.equal(created.product_entry_id,id);assert.equal(currentDesignJourney(product),created.journey_id);assert.equal(new URL(location.href).searchParams.get('journey_id'),created.journey_id);
 stop();history.state={router:true};stop=trackDesignJourney(product);await tick();assert.ok(calls[1].url.endsWith(created.journey_id));assert.equal(calls[1].options.method,undefined);assert.equal(currentDesignJourney(product),created.journey_id);assert.equal(history.state.router,true);stop();
});
test('independent new action creates a new intent without inventing a product view',async t=>{
 const {history,location}=setup(t),calls=mockApi(t);let stop=trackDesignJourney(product);await tick();stop();
 history.state={};location.href=`http://localhost:3000/designs/new?product_id=${product}`;stop=trackDesignJourney(product);await tick();stop();
 const bodies=calls.map(c=>JSON.parse(c.options.body));assert.notEqual(bodies[0].journey_id,bodies[1].journey_id);assert.ok(bodies.every(b=>!('product_entry_id' in b)));
});
test('saved designs resume verified attribution; missing historical links never create an intent',async t=>{
 setup(t);let calls=mockApi(t,{resume:false});let stop=trackDesignJourney(product,id);await tick();assert.equal(currentDesignJourney(product),null);assert.equal(calls.length,1);assert.ok(calls[0].url.includes('design_id='));assert.equal(calls[0].options.method,undefined);stop();t.mock.restoreAll();
 t.mock.property(globalThis,'BroadcastChannel',undefined);calls=mockApi(t);stop=trackDesignJourney(product,id);await tick();assert.equal(currentDesignJourney(product),id);stop();
});
test('logout drops transient continuation and late creation cannot restore it',async t=>{
 const {win,history,location}=setup(t,`&product_entry_id=${id}`);let finish;
 t.mock.method(globalThis,'fetch',async url=>url==='/api/auth/session'?Response.json({user_id:'customer-a',capability:'Customer'}):new Promise(resolve=>{finish=resolve;}));
 const stop=trackDesignJourney(product);await tick();win.dispatchEvent(new Event('weavelink-session-changed'));
 finish(Response.json({journey_id:id,product_id:product}));await tick();assert.equal(currentDesignJourney(product),null);assert.deepEqual(history.state,{router:true});assert.equal(new URL(location.href).searchParams.get('product_entry_id'),null);stop();
});

test('new checkout creates a separate intent; quote correction with an explicit reference resumes it',async t=>{
 const {history}=setup(t),calls=mockApi(t);let stop=trackDesignJourney(product,id,true);await tick();
 const created=JSON.parse(calls[0].options.body);assert.equal(created.template,'existing_design_checkout');assert.equal(created.origin_design_id,id);assert.equal(calls[1].url,'/api/analytics/checkout');assert.equal(currentCheckoutJourney(product,id),created.journey_id);stop();
 history.state={};stop=trackDesignJourney(product,id,true);await tick();assert.ok(calls[2].url.includes('journey_id='));assert.equal(calls[2].options.method,undefined);assert.equal(calls[3].url,'/api/analytics/checkout');stop();
});

test('invalid explicit continuation remains unknown and is never replaced with a new intent',async t=>{
 const {win,location}=setup(t,`&journey_id=${id}`),calls=[];
 t.mock.method(globalThis,'fetch',async(url,options)=>{if(url==='/api/auth/session')return Response.json({user_id:'customer-a',capability:'Customer'});calls.push({url,options});return new Response(null,{status:409});});
 const stop=trackDesignJourney(product,id,true);await tick();win.dispatchEvent(new Event('focus'));await tick();
 assert.equal(new URL(location.href).searchParams.get('journey_id'),id);assert.equal(currentCheckoutJourney(product,id),null);assert.ok(calls.every(c=>c.options.method===undefined));stop();
});
