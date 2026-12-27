import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {customerPageSize,customerStatuses,listCustomerAccounts} from "../apps/staff/src/lib/customer-accounts.ts";

// MFG-03 FR-009: the read-only Customer accounts list for System Admin.
const {Pool}=createRequire(new URL("../packages/auth/package.json",import.meta.url))("pg");
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";
const token="a".repeat(64),cookie=`__Host-weavelink_staff=${token}`;
function database(t,{admin=true,rows=[]}={}){
 const calls=[];
 t.mock.method(Pool.prototype,"connect",async()=>({release(){},async query(sql,values=[]){calls.push({sql,values});
  if(sql.includes("resolve_session"))return {rows:admin?[{}]:[]};
  return {rows:sql.includes("with customers")?rows:[]};
 }}));
 return calls;
}
const listed=calls=>calls.find(c=>c.sql.includes("with customers"));

test("Only a signed-in System Admin can list Customer accounts",async t=>{
 const calls=database(t,{admin:false});
 assert.equal(await listCustomerAccounts(null,"","",1),null);assert.equal(calls.length,0);
 assert.equal(await listCustomerAccounts(cookie,"","",1),null);
 const check=calls.find(c=>c.sql.includes("resolve_session"));
 assert.match(check.sql,/'SystemAdmin'=any\(a\.roles\)/);assert.ok(!check.values.includes(token),"the raw session token must not reach the database");
 assert.equal(listed(calls),undefined);
});

test("Search, status and page are bound values; 20 rows are shown and an extra row means there is a next page",async t=>{
 const rows=Array.from({length:customerPageSize+1},(_,i)=>({user_id:String(i)})),calls=database(t,{rows});
 const search="50%' or 1=1 --",result=await listCustomerAccounts(cookie,search,"Verified",3),{sql,values}=listed(calls);
 assert.deepEqual(values,[search,"Verified",21,40]);assert.ok(!sql.includes(search));
 assert.equal(result.accounts.length,20);assert.equal(result.hasMore,true);
 t.mock.restoreAll();database(t,{rows:rows.slice(0,20)});
 assert.equal((await listCustomerAccounts(cookie,"","",1)).hasMore,false);
});

test("The list only reads, covers the four statuses and hides the name and email of a closed account",async t=>{
 const calls=database(t);await listCustomerAccounts(cookie,"","",1);const {sql}=listed(calls);
 assert.deepEqual([...customerStatuses],["Verified","Pending verification","Inactive","Closed"]);
 for(const status of customerStatuses)assert.ok(sql.includes(`'${status}'`));
 assert.match(sql,/case when closed_at is null then full_name end/);assert.match(sql,/case when closed_at is null then email end/);
 assert.match(sql,/where customer_capability/);assert.ok(!calls.some(c=>/\b(insert|update|delete)\b/i.test(c.sql)));
});
