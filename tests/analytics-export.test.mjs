import test from 'node:test';
import assert from 'node:assert/strict';
import {exportTable,exportCsv,maskExportEmail,exportDownloadLifetime} from '../packages/domain/analytics/export.ts';
const id='00000000-0000-4000-8000-000000000001';
const context={result_id:id,generated_at:'2026-11-09T08:00:00Z',source_watermark:'2026-11-09T07:59:00Z',definition_version:'v1',start_date:'2026-11-01',end_date:'2026-11-10',buyer_type:null,product_id:null,coverage:'Synthetic history only'};
const customer={customer_id:id,display_name:'Synthetic customer',masked_email:'d***@example.invalid',first_order_date:'2026-11-01',order_count:2};
test('CSV neutralizes formula text, quotes delimiters/newlines, and retains numeric negatives',()=>{
 for(const display_name of ['=1+1','+SUM(A1)','-2+3','@SUM(A1)','  =1','\t=1','\n=1']) {
  const file=exportCsv('customers',[{...customer,display_name}],context);
  assert.ok(file.csv.includes(`"'${display_name}"`));assert.equal(file.rowCount,1);
 }
 const text=exportCsv('customers',[{...customer,display_name:'A,"B"\nC'}],context).csv;
 assert.ok(text.includes('"A,""B""\nC"'));
 const money=exportCsv('revenue',[{date:'2026-11-01',value:-50,cash_collected_vnd:-20,design_fee_revenue_vnd:-10,currency:'VND'}],context).csv;
 assert.ok(money.includes('"2026-11-01",-50,-20,-10,"VND"'));
});
test('only explicitly allowed fields and masked customer emails reach exports',()=>{
 assert.equal(maskExportEmail('demo@example.invalid'),'d***@example.invalid');
 assert.throws(()=>maskExportEmail('bad@address'));
 for(const extra of ['email','address','crm_note','prompt'])assert.throws(()=>exportTable('customers',[{...customer,[extra]:'private'}],context),/COLUMNS/);
 assert.throws(()=>exportTable('customers',[{...customer,masked_email:'demo@example.invalid'}],context),/UNMASKED/);
 const {display_name,...missing}=customer;
 assert.throws(()=>exportTable('customers',[missing],context),/COLUMNS/);
 assert.throws(()=>exportTable('raw_events',[],context),/UNSUPPORTED/);
 assert.throws(()=>exportTable('customers',[],{...context,prompt:'private'}),/CONTEXT/);
});
test('source context and unknowns survive; malformed values never become fabricated zeros',()=>{
 const table=exportTable('customers',[{...customer,order_count:null}],context);
 assert.equal(table.rows[0].at(-1),null);assert.equal(table.metadata.source_watermark,context.source_watermark);
 assert.match(table.metadata.date_basis,/lifetime/);
 for(const order_count of [-1,1.5,NaN,Infinity,Number.MAX_SAFE_INTEGER+1,'2'])assert.throws(()=>exportTable('customers',[{...customer,order_count}],context),/NUMBER/);
 assert.throws(()=>exportTable('customers',[{...customer,first_order_date:'2026-02-30'}],context),/DATE/);
 assert.throws(()=>exportTable('customers',[{...customer,display_name:'a\0b'}],context),/TEXT/);
 assert.equal(exportCsv('customers',[],context).rowCount,0);
});
test('100000 row cap is enforced before serialization',()=>{
 assert.throws(()=>exportTable('customers',Array(100001).fill(customer),context),/ROW_LIMIT/);
 assert.equal(exportTable('customers',Array(100000).fill(customer),context).rows.length,100000);
});
test('download expires within ten minutes and never beyond file lifetime',()=>{
 const now=new Date('2026-11-09T00:00:00Z');
 assert.equal(exportDownloadLifetime(now,new Date('2026-11-16T00:00:00Z')),600);
 assert.equal(exportDownloadLifetime(now,new Date(+now+59999)),59);
 for(const expiry of [new Date(+now),new Date(+now-1),new Date(+now+999),new Date(NaN)])assert.throws(()=>exportDownloadLifetime(now,expiry));
});
