import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {tryOn} from "../apps/storefront/src/lib/design-tryon.ts";
import {RealtimeClient} from "@supabase/realtime-js";
import {previewSession,sealPreview,openPreview,transferPreview} from "../apps/storefront/src/lib/preview-transfer.ts";

test("S23 QR transfers only an authenticated PNG and isolates each scan session",async()=>{
  const sender=await previewSession(),phone=await previewSession(sender.code),other=await previewSession();
  assert.equal(sender.topic,phone.topic);
  assert.notEqual(sender.topic,other.topic);
  assert.ok(!sender.topic.includes(sender.code));
  await assert.rejects(previewSession("invalid"));
  const png=Uint8Array.from(Buffer.from(await img("png"),"base64"));
  const sealed=await sealPreview(sender.key,png.buffer);
  assert.deepEqual(new Uint8Array(await openPreview(phone.key,sealed)),png);
  await assert.rejects(openPreview(other.key,sealed));
  await assert.rejects(openPreview(phone.key,sealed.slice(1)));
  await assert.rejects(openPreview(phone.key,await sealPreview(sender.key,new ArrayBuffer(40))));
});
test("S23 keeps one QR for simultaneous, mid-transfer and later scans until expiry",{timeout:5000},async t=>{
  globalThis.window=new EventTarget();
  globalThis.location={origin:"https://store.example.invalid"};
  process.env.NEXT_PUBLIC_TRYON_REALTIME=location.origin;
  process.env.NEXT_PUBLIC_TRYON_KEY="synthetic";
  const clients=new Map(),midway=Promise.withResolvers(),joined=Promise.withResolvers(),resume=Promise.withResolvers();
  let broadcasts=0;
  const bytes=Buffer.concat([Buffer.from(await img("png"),"base64"),Buffer.alloc(400000)]);
  const preview=URL.createObjectURL(new Blob([bytes]));
  t.after(()=>{
    window.dispatchEvent(new Event("pagehide"));
    URL.revokeObjectURL(preview);
    delete globalThis.window;delete globalThis.location;
    delete process.env.NEXT_PUBLIC_TRYON_REALTIME;delete process.env.NEXT_PUBLIC_TRYON_KEY;
  });
  t.mock.timers.enable({apis:["setTimeout","Date"]});
  t.mock.method(RealtimeClient.prototype,"disconnect",function(){clients.delete(this);});
  t.mock.method(RealtimeClient.prototype,"channel",function(){
    const handlers={},self=this;
    clients.set(self,handlers);
    return {
      on(_,filter,fn){handlers[filter.event]=fn;},
      subscribe(fn){fn("SUBSCRIBED");},
      async send({event,payload}){
        if(event==="start")broadcasts++;
        for(const [peer,listeners] of clients)if(peer!==self)listeners[event]?.({payload});
        if(event==="ready"&&clients.size===4)joined.resolve();
        if(event==="chunk"){midway.resolve();await resume.promise;}
        return "ok";
      }
    };
  });
  const updates=[],ready=Promise.withResolvers();
  transferPreview({preview},state=>{updates.push(state);ready.resolve(state.qr);});
  const qr=await ready.promise,code=new URL(qr).hash.slice(1);
  async function scan(){
    const {png}=await new Promise(resolve=>transferPreview({code},resolve));
    assert.deepEqual(Buffer.from(await png.arrayBuffer()),bytes);
  }
  const first=scan();
  await midway.promise;
  assert.deepEqual(updates,[{qr}]);
  const second=scan(),third=scan();
  await joined.promise;
  resume.resolve();
  await Promise.all([first,second,third]);
  assert.equal(broadcasts,2);
  t.mock.timers.tick(90000);
  await scan();
  assert.equal(broadcasts,3);
  assert.deepEqual(updates,[{qr}]);
  assert.equal(clients.size,1);
  t.mock.timers.tick(30000);
  assert.match(updates.at(-1).message,/expired/);
  assert.equal(clients.size,0);
});
const require=createRequire(new URL("../packages/auth/package.json",import.meta.url)),{Pool}=require("pg");
const sharp=createRequire(new URL("../apps/storefront/package.json",import.meta.url))("sharp");
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";
process.env.STOREFRONT_ORIGIN="https://store.example.invalid";
const cookie="__Host-weavelink_customer="+"a".repeat(64);
const req=(body,origin=process.env.STOREFRONT_ORIGIN)=>new Request(`${process.env.STOREFRONT_ORIGIN}/api/designs/try-on`,{method:"POST",headers:{Cookie:cookie,Origin:origin,"Content-Type":"application/json"},body:JSON.stringify(body)});
const img=async(fmt)=>(await sharp({create:{width:8,height:8,channels:3,background:"white"}})[fmt]().toBuffer()).toString("base64");
function db(t,{used=0,running=0}={}){const calls=[];t.mock.method(Pool.prototype,"connect",async()=>({release(){},async query(sql,args){calls.push({sql,args});
 if(sql.includes("resolve_session"))return {rows:[{user_id:"00000000-0000-4000-8000-0000000000c1",capability:"Customer"}]};
 if(sql.includes("select used from"))return {rows:[{used}]};
 if(sql.includes("count(*)::integer as n"))return {rows:[{n:running}]};
 return {rows:[]};}}));return calls;}
const env=()=>{process.env.MFG05_TRYON_ENABLED="true";process.env.MFG05_TRYON_URL="https://n8n.example.invalid/webhook/t";process.env.MFG05_TRYON_SECRET="synthetic";process.env.MFG05_TRYON_REQUEST_BUDGET="10";process.env.MFG05_TRYON_PER_CUSTOMER_BUDGET="3";};
test("S23 try-on is off by default and never contacts the provider without explicit consent",async t=>{
 const fetchMock=t.mock.method(globalThis,"fetch",async()=>{throw Error("unexpected provider call");});db(t);
 const body={consent:true,revision:1,person_base64:await img("jpeg"),garment_base64:await img("png")};
 delete process.env.MFG05_TRYON_ENABLED;assert.equal((await tryOn(req(body))).status,503);
 env();
 assert.equal((await tryOn(req(body,"https://evil.example"))).status,403);
 assert.equal((await tryOn(req({...body,consent:false}))).status,422);
 assert.equal((await tryOn(req({...body,consent:"yes"}))).status,422);
 assert.equal((await tryOn(req({...body,garment_base64:await img("jpeg")}))).status,422);
 assert.equal((await tryOn(req({...body,extra:1}))).status,422);
 assert.equal(fetchMock.mock.callCount(),0);
});
test("S23 enforces one running try-on per customer and returns only a validated PNG with the design revision",async t=>{
 env();db(t,{running:1});
 const body={consent:true,revision:7,person_base64:await img("jpeg"),garment_base64:await img("png")};
 assert.equal((await tryOn(req(body))).status,429);
 t.mock.restoreAll();db(t);const out=await img("png");let sent;
 t.mock.method(globalThis,"fetch",async(url,init)=>{sent=JSON.parse(init.body);return Response.json({contract_version:1,image_base64:out});});
 const ok=await tryOn(req(body));assert.equal(ok.status,200);assert.equal(ok.headers.get("x-design-revision"),"7");assert.equal(ok.headers.get("content-type"),"image/png");
 assert.equal(sent.consent,true);assert.ok(sent.person_base64&&sent.garment_base64);assert.deepEqual(Object.keys(sent).sort(),["consent","contract_version","garment_base64","person_base64"]);
 t.mock.restoreAll();db(t);t.mock.method(globalThis,"fetch",async()=>Response.json({contract_version:1,image_base64:await img("jpeg")}));
 assert.equal((await tryOn(req(body))).status,503);
});
