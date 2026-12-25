import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {tryOn} from "../apps/storefront/src/lib/design-tryon.ts";
import {RealtimeClient} from "@supabase/realtime-js";
import {previewSession,sealPreview,openPreview,transferPreview} from "../apps/storefront/src/lib/preview-transfer.ts";
import {boothFrames,drawFrame,fitPhoto,frames,photoWindow} from "../apps/storefront/src/app/designs/new/booth-frame.ts";

test("S23 booth defaults to Polo and offers the eleven approved frames in order",()=>{
  assert.deepEqual(boothFrames,["Polo","Stitch","VJCBI","LMS","New Year","Hanami","Black","Dots","White","Bow","Meow"]);
});

test("S23 booth photo zoom and drag stay within the fixed window",()=>{
  const start=fitPhoto(1536,1024);
  assert.ok(start.w>=750&&start.h>=photoWindow.h-.01&&start.x===0&&start.y===0);
  const far=fitPhoto(1536,1024,{zoom:9,x:1e5,y:-1e5});
  assert.equal(far.zoom,3);
  assert.equal(far.x,(far.w-750)/2);
  assert.equal(far.y,-(far.h-photoWindow.h)/2);
  const whole=fitPhoto(1536,1024,{zoom:0,x:0,y:0});
  assert.ok(Math.abs(whole.w-750)<.01&&whole.h<photoWindow.h);
});

test("S23 every booth frame exports as a 1080x1920 story",t=>{
  globalThis.document={documentElement:{lang:"en"}};
  globalThis.Path2D=class {};
  t.after(()=>{delete globalThis.document;delete globalThis.Path2D;});
  const context=new Proxy({},{get:(_,key)=>key==="measureText"?()=>({width:300}):key==="createLinearGradient"?()=>({addColorStop(){}}):()=>{},set:()=>true});
  for(const [w,h] of [[1024,1536],[1536,1024]]){
    for(const frame of frames){
      const canvas={getContext:()=>context};
      drawFrame(canvas,{naturalWidth:w,naturalHeight:h},frame,{fontFamily:"sans-serif"});
      assert.deepEqual([canvas.width,canvas.height],[1080,1920]);
    }
  }
});

test("S23 booth frames keep the whole try-on inside the mat and include the local thank-you",t=>{
  globalThis.document={documentElement:{lang:"en"}};
  globalThis.Path2D=class {};
  t.after(()=>{delete globalThis.document;delete globalThis.Path2D;});
  const noop=()=>{};
  for(const frame of frames)for(const [w,h,lang] of [[1024,1536,"en"],[1536,1024,"vi"]]){
    document.documentElement.lang=lang;
    const photo={naturalWidth:w,naturalHeight:h},labels=[];
    let image;
    const canvas={getContext:()=>({
      scale:noop,clip:noop,setLineDash:noop,beginPath:noop,roundRect:noop,fill:noop,stroke:noop,save:noop,translate:noop,rotate:noop,transform:noop,ellipse:noop,restore:noop,
      createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop}),
      strokeText:noop,measureText:()=>({width:300}),
      drawImage:(...args)=>{image=args;},fillText:value=>labels.push(value.toLowerCase())
    })};
    drawFrame(canvas,photo,frame,{fontFamily:"sans-serif",fontWeight:400});
    const [source,x,y,width,height]=image;
    assert.equal(source,photo);
    assert.equal(image.length,5);
    const booth=boothFrames.includes(frame);
    // Offered frames fill one fixed window (the overflow is clipped); the rest keep the photo whole.
    if(booth)assert.ok(x<=125.01&&y<=285.01&&x+width>=874.99&&y+height>=1000*16/9-370.01);
    else assert.ok(x>0&&y>0&&x+width<1000&&y+height<1000*canvas.height/canvas.width);
    assert.ok(Math.abs(width/height-w/h)<.001);
    const copy=labels.join(" ");
    if(frame==="Stitch"){
      const mascot={naturalWidth:472,naturalHeight:760},layers=[],ctx=canvas.getContext();
      ctx.drawImage=(...args)=>layers.push(args);
      drawFrame({getContext:()=>ctx},photo,frame,{fontFamily:"sans-serif"},true,mascot);
      assert.deepEqual(layers.map(([source])=>source),[photo,mascot]);
      assert.ok(copy.includes("dony"));
    }
    if(frame==="Polo"){
      const polo={naturalWidth:941,naturalHeight:1672},mascot={naturalWidth:620,naturalHeight:766},layers=[];
      const ctx=canvas.getContext();
      const text=[],poloCaption={naturalWidth:600,naturalHeight:504};
      ctx.fillText=(value,x)=>text.push([value,x]);
      ctx.drawImage=(...args)=>layers.push(args);
      for(const thumbnail of [true,false]){
        layers.length=text.length=0;
        drawFrame({getContext:()=>ctx},photo,frame,{fontFamily:"sans-serif"},thumbnail,polo,mascot,{poloCaption});
        assert.deepEqual(text,[["DONY  •  GROUP B",500]]);
        const [sheet,sx,sy,sw,sh,left,top,dw,dh]=layers.pop();
        assert.deepEqual([sheet,sx,sy,sw,sh],[poloCaption,0,lang==="vi"?0:252,600,252]);
        // Both rows include ten transparent pixels below the shadow.
        assert.ok(left>340&&top>=photoWindow.y+photoWindow.h+18&&top+dh*(sh-10)/sh<16000/9-133);
        assert.ok(Math.abs(dw/dh-sw/sh)<.001);
      }
      assert.deepEqual(layers.map(([source])=>source),[polo,polo,polo,polo,photo,mascot]);
      for(const [,,,sw,sh,,,dw,dh] of [layers[0],layers[2]])assert.ok(Math.abs(sw/sh-dw/dh)<.001);
      assert.equal(layers[3][7],125);
      const [,mx,,mw,mh]=layers[5];
      assert.ok(mx+mw<400&&Math.abs(mw/mh-620/766)<.001);
    }
    if(frame==="Replay"||frame==="Studio"){
      const art={naturalWidth:941,naturalHeight:1672},ctx=canvas.getContext(),layers=[];
      ctx.drawImage=(...args)=>layers.push(args);
      drawFrame({getContext:()=>ctx},photo,frame,{fontFamily:"sans-serif",fontWeight:400},true,art);
      assert.deepEqual(layers.map(([source])=>source),[art,art,art,photo]);
      for(const [,,,sw,sh,,,dw,dh] of [layers[0],layers[2]])assert.ok(Math.abs(sw/sh-dw/dh)<.001);
      assert.equal(layers[1][6],y);
      assert.equal(layers[1][8],height);
      assert.equal(layers[2][6],y+height);
      assert.deepEqual(layers[3],image);
    }
    if(frame==="New Year"){
      assert.ok(labels.includes("2027"));
      assert.ok(copy.includes(lang==="vi"?"chúc mừng năm mới":"happy new year"));
    }
    const tile=["Amalfi","Tennis","Vinyl","Sakura","Coast","Matcha","Dusk","Club","Hạ Long"].indexOf(frame);
    if(tile>=0){
      const sheet={naturalWidth:1024,naturalHeight:tile>=8?768:1536},ctx=canvas.getContext(),layers=[];
      ctx.drawImage=(...args)=>layers.push(args);
      drawFrame({getContext:()=>ctx},photo,frame,{fontFamily:"sans-serif",fontWeight:400},true,sheet);
      assert.equal(layers.pop()[0],photo);
      assert.equal(layers.length,frame==="Club"?4:3);
      assert.equal(layers.at(-2)[8],boothFrames.includes(frame)?photoWindow.h:height);
      const left=tile%2*512,top=Math.floor(tile%4/2)*768;
      for(const [source,sx,sy,sw,sh] of layers){
        assert.equal(source,sheet);
        assert.ok(sx>=left&&sx+sw<=left+512&&sy>=top&&sy+sh<=top+768);
        assert.ok(sw>0&&sh>0);
      }
      for(const [,,,sw,sh,,,dw,dh] of [layers[0],layers.at(-1)])assert.ok(Math.abs(sw/sh-dw/dh)<.001);
      const drawnHeight=layers.reduce((sum,layer)=>sum+layer[8],0);
      assert.ok(Math.abs(drawnHeight-1000*canvas.height/canvas.width)<4);
      assert.equal(layers.at(-1)[5]+layers.at(-1)[7],1000);
    }
    if(frame==="Flight")assert.ok(copy.includes("boarding pass"));
    if(frame==="LMS"){
      assert.ok(labels.includes("group b")&&!copy.includes("vjcbi"));
      const badge={naturalWidth:192},ctx=canvas.getContext();
      const layers=[];
      ctx.drawImage=(...args)=>layers.push(args);
      drawFrame({getContext:()=>ctx},photo,frame,{fontFamily:"sans-serif",fontWeight:400},false,badge);
      assert.deepEqual(layers.map(([source])=>source),[photo,badge]);
      const [,left,top,w,h]=layers[1];
      assert.ok(w===h&&left>=0&&top>=0&&left+w<250&&top+h<250);
    }
    if(frame==="VJCBI"){
      assert.ok(labels.includes("vjcbi"));
      assert.doesNotMatch(copy,/trường kinh doanh|vietnam - japan/);
      const banner={naturalWidth:973},sources=[];
      const ctx=canvas.getContext();
      ctx.drawImage=(source,sx,sy,sw,sh,x,y,w,h)=>{
        sources.push(source);
        if(source===banner){
          assert.ok(sx+sw<205&&sy+sh<83);
          assert.equal(x+w/2,500);
          assert.equal(w*sh,h*sw);
        }
      };
      drawFrame({getContext:()=>ctx},photo,frame,{fontFamily:"sans-serif",fontWeight:400},false,banner);
      assert.deepEqual(sources,[banner,photo]);
    }
    for(const label of ["weavelink","group b",lang==="vi"?"cảm ơn bạn đã trải nghiệm booth!":"thank you for visiting our booth!"])assert.ok(copy.includes(label));
  }
});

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
