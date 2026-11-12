import test from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import {exportFile} from '../apps/staff/src/lib/analytics-export-worker.ts';
test('Excel cells preserve hostile labels as literal strings and retain snapshot context',async()=>{
 const id='00000000-0000-4000-8000-000000000001';
 const context={result_id:id,generated_at:'2026-11-09T00:00:00Z',source_watermark:'2026-11-09T00:00:00Z',definition_version:'v1',start_date:'2026-11-01',end_date:'2026-11-10',buyer_type:null,product_id:null,coverage:'Synthetic'};
 const file=await exportFile('customers','xlsx',[{customer_id:id,display_name:'=HYPERLINK("https://invalid")',masked_email:'x***@example.invalid',first_order_date:'2026-11-01',order_count:1}],context);
 const workbook=new ExcelJS.Workbook();await workbook.xlsx.load(file.data);
 const cell=workbook.getWorksheet('Report').getCell('B2');assert.equal(cell.type,ExcelJS.ValueType.String);assert.equal(cell.value,'=HYPERLINK("https://invalid")');
 assert.equal(workbook.getWorksheet('Context').getCell('B1').value,id);assert.equal(file.count,1);
});
