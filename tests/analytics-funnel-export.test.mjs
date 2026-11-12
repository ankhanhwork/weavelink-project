import test from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import {orderApprovalFunnel} from '../packages/domain/analytics/order-approval.ts';
import {approvalExportRows} from '../packages/domain/analytics/funnel-export.ts';
import {exportTable,exportCsv} from '../packages/domain/analytics/export.ts';
import {exportFile} from '../apps/staff/src/lib/analytics-export-worker.ts';
import {orderWaiting} from '../packages/domain/analytics/waiting.ts';
const context={result_id:'00000000-0000-4000-8000-000000000001',generated_at:'2026-11-10T00:00:00Z',source_watermark:'2026-11-10T00:00:00Z',definition_version:'mfg11-order-approval-v1',start_date:'2026-11-01',end_date:'2026-11-11',buyer_type:null,product_id:null,coverage:'Partial approval only; waiting unavailable'};
const orders=[1,2,3].map(n=>({order_id:String(n),created_at:'2026-11-09T00:00:00Z',events:[{event_type:'OrderCreated',created_at:'2026-11-09T00:00:00Z',design_version_id:null},...(n===1?[{event_type:'DigitalDesignApproved',created_at:'2026-11-09T00:00:01.500Z',design_version_id:'v1'}]:[])]}));

test('aggregate export matches chart fractions and fractional durations without raw identifiers',()=>{
 const report=orderApprovalFunnel(orders,{mode:'as_of',observed_until:context.source_watermark});
 const rows=approvalExportRows(report),table=exportTable('funnel',rows,context);
 assert.equal(rows[1].overall_conversion,1/3);assert.equal(rows[1].transition_median_seconds,1.5);
 assert.equal(rows[1].current_state_order_count,null);assert.equal(rows[1].open_wait_median_seconds,null);
 assert.ok(!table.columns.includes('order_id'));assert.ok(exportCsv('funnel',rows,context).csv.includes(context.result_id));
 for(const bad of [{overall_conversion:1.1},{transition_median_seconds:NaN},{count:0.5},{order_id:'leak'}])assert.throws(()=>exportTable('funnel',[{...rows[1],...bad}],context),/INVALID_EXPORT/);
});

test('fixed-follow-up empty eligibility remains N/A in Excel and preserves snapshot metadata',async()=>{
 const rows=approvalExportRows(orderApprovalFunnel(orders,{mode:'fixed_follow_up',follow_up_days:7,observed_until:context.source_watermark}));
 assert.equal(rows[0].eligible,0);assert.equal(rows[0].immature,3);assert.equal(rows[0].overall_conversion,null);
 const file=await exportFile('funnel','xlsx',rows,context),book=new ExcelJS.Workbook();await book.xlsx.load(file.data);
 const sheet=book.getWorksheet('Report'),columns=exportTable('funnel',rows,context).columns;
 assert.equal(sheet.getCell(2,columns.indexOf('overall_conversion')+1).value,null);
 assert.equal(sheet.getCell(2,columns.indexOf('follow_up_days')+1).value,7);
 assert.equal(book.getWorksheet('Context').getCell('B1').value,context.result_id);assert.equal(file.count,9);
});

test('current-state export keeps its full-cohort counts separate from conversion eligibility',()=>{
 const report=orderApprovalFunnel(orders,{mode:'fixed_follow_up',follow_up_days:7,observed_until:context.source_watermark});
 const waiting=orderWaiting(orders.map(o=>({...o,status:'AwaitingDigitalApproval',current_sample_cycle:1,design_version_id:'v1'})),context.source_watermark).summary;
 const rows=approvalExportRows({...report,waiting}),state=rows[9];assert.equal(state.row_kind,'current_state');assert.equal(state.current_state_order_count,3);assert.equal(state.eligible,0);assert.equal(state.overall_conversion,null);assert.equal(state.open_wait_sample_size,3);
 assert.doesNotThrow(()=>exportTable('funnel',rows,context));
 const {row_kind,current_state,open_wait_min_seconds,open_wait_max_seconds,open_wait_sample_size,unknown_wait_count,...legacy}=rows[0];
 assert.doesNotThrow(()=>exportTable('funnel',[legacy],context));
});
