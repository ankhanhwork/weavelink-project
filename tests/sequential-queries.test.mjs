import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,readdirSync} from 'node:fs';

// One database connection runs one query at a time; pg 9 removes the queue that hides overlapping calls.
// These two files wait for fonts and browser images, not for the database.
const allowed=new Set(['apps/staff/src/lib/contract-pdf.ts','apps/storefront/src/lib/design-preview/render.js']);
test('server code never sends parallel queries on one connection',()=>{
 const files=['apps/staff/src/lib','apps/storefront/src/lib','apps/staff/src/app/api','apps/storefront/src/app/api','packages'].flatMap(dir=>readdirSync(dir,{recursive:true}).map(f=>`${dir}/${f}`.replaceAll('\\','/')))
  .filter(f=>/\.(ts|js|mjs)$/.test(f)&&!f.includes('node_modules'));
 assert.ok(files.includes('packages/domain/production/batch-store.ts'));
 assert.deepEqual(files.filter(f=>!allowed.has(f)&&/Promise\.(all|allSettled|race|any)\(/.test(readFileSync(f,'utf8'))),[]);
});
