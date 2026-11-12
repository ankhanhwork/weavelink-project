import test from 'node:test';
import assert from 'node:assert/strict';
import {readBody} from '../packages/auth/src/http.ts';

test('workflow JSON stops and cancels as soon as its byte limit is exceeded',async()=>{
 let reads=0,cancelled=false;
 const stream=new ReadableStream({pull(controller){reads++;controller.enqueue(new Uint8Array(32769));},cancel(){cancelled=true;}},{highWaterMark:0});
 await assert.rejects(readBody(new Response(stream,{headers:{'Content-Type':'application/json'}}),65536));
 assert.equal(reads,2);assert.equal(cancelled,true);
});
test('workflow JSON accepts the byte boundary and rejects unsupported shapes and media',async()=>{
 const value={answer:'a'.repeat(65523)},json=JSON.stringify(value);
 assert.equal(Buffer.byteLength(json),65536);
 assert.deepEqual(await readBody(Response.json(value),65536),value);
 for(const response of [Response.json([]),Response.json(null),new Response('{}'),new Response('{',{headers:{'Content-Type':'application/json'}})])await assert.rejects(readBody(response,65536));
 await assert.rejects(readBody(Response.json({answer:'é'.repeat(32762)}),65536));
});
