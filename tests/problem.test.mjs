import {test} from "node:test";
import assert from "node:assert/strict";
import {LOST_CONNECTION,problemText,sessionEnded} from "../apps/storefront/src/lib/problem.ts";
import {viMessages} from "../packages/auth/src/vi-dictionary.ts";

test("A dropped connection gives advice instead of the browser's text (BUG-41)",async()=>{
 const dropped=await fetch("http://127.0.0.1:1/").catch(e=>e);
 assert.ok(dropped instanceof TypeError);assert.equal(problemText(dropped,"Could not submit order."),LOST_CONNECTION);
 assert.equal(problemText(new Error("MOQ_NOT_MET: Too few."),"x"),"MOQ_NOT_MET: Too few.");assert.equal(problemText("?","Could not submit order."),"Could not submit order.");
 assert.ok(viMessages[LOST_CONNECTION]);
});
test("Both session messages offer sign-in; other refusals do not (BUG-39)",()=>{
 for(const m of ["AUTHENTICATION_REQUIRED: Please sign in as a Customer. · r1","Your session has ended. Please sign in again."])assert.equal(sessionEnded(m),true,m);
 assert.equal(sessionEnded("CUSTOMER_REQUIRED: A Customer session is required."),false);
});
