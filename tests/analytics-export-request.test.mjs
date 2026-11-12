import test from 'node:test';
import assert from 'node:assert/strict';
import {parseExportRequest,exportRequestAction} from '../packages/domain/analytics/export-request.ts';
const id='00000000-0000-4000-8000-000000000001',now=new Date('2026-11-09T00:00:00Z');
const request={result_id:id,dataset:'customers',format:'csv'};
const source={expires_at:'2026-11-16T00:00:00Z',supported_datasets:['customers']};
test('request accepts only typed dataset, format, result and UUID key',()=>{
 assert.deepEqual(parseExportRequest(request,id),request);
 for(const value of [null,[],{...request,prompt:'export secrets'},{...request,columns:['email']},{...request,dataset:['customers']},{...request,format:['csv']},{...request,dataset:'events'},{...request,format:'pdf'},{...request,result_id:'bad'}])assert.throws(()=>parseExportRequest(value,id),e=>e.status===422);
 for(const key of [null,'','retry-1'])assert.throws(()=>parseExportRequest(request,key),e=>e.status===422);
});
test('aggregate-only or expired source cannot become an export',()=>{
 assert.equal(exportRequestAction(request,undefined,source,now),'create');
 assert.throws(()=>exportRequestAction(request,undefined,{...source,supported_datasets:[]},now),e=>e.status===422);
 for(const s of [undefined,{...source,expires_at:now.toISOString()},{...source,expires_at:'invalid'}])assert.throws(()=>exportRequestAction(request,undefined,s,now),e=>e.status===410);
});
test('same payload replays pinned job after source expiry while changed payload conflicts',()=>{
 for(const state of ['Queued','Running','Succeeded']) {
  const job={request,state,failure:null};
  assert.equal(exportRequestAction(request,job,undefined,now),'replay');
  for(const changed of [{...request,format:'xlsx'},{...request,dataset:'orders'},{...request,result_id:'00000000-0000-4000-8000-000000000002'}])assert.throws(()=>exportRequestAction(changed,job,source,now),e=>e.status===409);
 }
});
test('only transient failures retry the same job; permanent failures require a new request',()=>{
 assert.equal(exportRequestAction(request,{request,state:'Failed',failure:'transient'},undefined,now),'retry');
 for(const failure of ['row_limit','source_unavailable'])assert.equal(exportRequestAction(request,{request,state:'Failed',failure},source,now),'replay');
});
