import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
const require=createRequire(new URL("../packages/auth/package.json",import.meta.url));
const {Pool}=require("pg");

test("Vercel and development use Supabase transaction pooling without changing credentials, TLS or direct endpoints",async t=>{
  const saved={DATABASE_URL:process.env.DATABASE_URL,VERCEL:process.env.VERCEL,NODE_ENV:process.env.NODE_ENV};
  t.after(()=>{for(const [key,value] of Object.entries(saved))if(value===undefined)delete process.env[key];else process.env[key]=value;});
  let options;
  t.mock.method(Pool.prototype,"connect",async function(){options=this.options;return {query:async()=>({rows:[]}),release(){}};});
  const cases=[
    ["1","aws-0-region.pooler.supabase.com","5432","6543"],
    ["0","aws-0-region.pooler.supabase.com","5432","5432"],
    ["1","aws-0-region.pooler.supabase.com","6543","6543"],
    ["1","db.example.invalid","5432","5432"],
    ["1","pooler.supabase.com.example.invalid","5432","5432"],
    ["0","aws-0-region.pooler.supabase.com","5432","6543","development"],
    ["0","db.example.invalid","5432","5432","development"],
  ];
  for(const [i,[vercel,host,port,expected,environment="test"]] of cases.entries()){
    process.env.VERCEL=vercel;
    process.env.NODE_ENV=environment;
    delete globalThis.weavelinkDevelopmentPool;
    process.env.DATABASE_URL=`postgresql://weavelink_web.fixture:synthetic@${host}:${port}/postgres?sslmode=disable`;
    const {withAuthConnection}=await import(`../packages/auth/src/database.ts?pool-case=${i}`);
    await withAuthConnection(async()=>{});
    const url=new URL(options.connectionString);
    assert.equal(url.port,expected);assert.equal(url.hostname,host);
    assert.equal(url.username,"weavelink_web.fixture");assert.equal(url.password,"synthetic");
    assert.equal(url.searchParams.has("sslmode"),false);
    assert.equal(options.ssl.rejectUnauthorized,true);assert.ok(options.ssl.ca);
    assert.equal(options.connectionTimeoutMillis,environment==="development"?12000:5000);
  }
  delete globalThis.weavelinkDevelopmentPool;
});
