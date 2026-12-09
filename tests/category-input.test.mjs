import {test} from "node:test";
import assert from "node:assert/strict";
import {categoryInput} from "../apps/staff/src/lib/category-input.ts";
const sub={action:"create",code:"polo_long",parent_code:"cat01",name_vi:" Polo dài tay ",name_en:"Long-sleeve polo",sort_order:10,compare_group:"uniform_top",price_key:"tee"};
test("MFG-04 5.6.1 category input mirrors the tree rules",()=>{
  assert.equal(categoryInput(sub).name_vi,"Polo dài tay");
  assert.deepEqual(categoryInput({...sub,code:"cat09",parent_code:null,compare_group:null,price_key:""}).price_key,null);
  for(const bad of [{...sub,code:"Polo"},{...sub,code:"9x"},{...sub,compare_group:null},{...sub,parent_code:null},{...sub,price_key:"socks"},{...sub,sort_order:1.5},{...sub,name_en:" "},{...sub,extra:1},{...sub,action:"delete"},{...sub,parent_code:null,compare_group:null}])
    assert.throws(()=>categoryInput(bad),{code:"INVALID_CATEGORY"});
});
