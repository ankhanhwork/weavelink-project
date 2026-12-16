import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import assert from "node:assert/strict";
import {test} from "node:test";

const graph=JSON.parse(readFileSync(new URL("../integrations/n8n/weavelink-mfg04-copilot.json",import.meta.url),"utf8"));
const nodes=new Map(graph.nodes.map(node=>[node.name,node]));
const id=(n)=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0");
const product=(n,branch="Polo")=>({product_id:id(n),product_version:1,branch,facts:{name:"Synthetic polo "+n,private_note:"omit me"}});
const request=(mode,overrides={})=>({contract_version:1,mode,question:mode==="route"?"What fabric is best?":"",answer_language:"en",history:[],products:[],...overrides});

function run(body,stubs={},workflowGraph=graph){
  const workflowNodes=new Map(workflowGraph.nodes.map(node=>[node.name,node]));
  let current="Catalogue webhook",data={body};
  const visited=new Map(),path=[];
  while(current){
    const node=workflowNodes.get(current);
    assert.ok(node,"Missing node "+current);
    assert.ok(!visited.has(current),"Unexpected cycle "+current);
    path.push(current);
    let output=0;
    if(node.type.endsWith(".code")){
      const sandbox={$input:{first:()=>({json:data}),all:()=>Array.isArray(data)?data.map(json=>({json})):[{json:data}]},$:name=>({first:()=>({json:visited.get(name)})})};
      const value=runInNewContext("(function(){"+node.parameters.jsCode+"})()",sandbox,{timeout:300});
      assert.equal(value.length,1);
      data=JSON.parse(JSON.stringify(value[0].json));
    }else if(node.type.endsWith(".switch")){
      output=runInNewContext(node.parameters.output.slice(3,-2),{$json:data},{timeout:300});
    }else if(node.type.endsWith(".vectorStorePinecone")){
      assert.ok(Object.hasOwn(stubs,current),"Unexpected Pinecone call at "+current);
      data=stubs[current];
    }else if(node.type.endsWith(".chainLlm")){
      assert.ok(Object.hasOwn(stubs,current),"Unexpected model call at "+current);
      data={text:JSON.stringify(stubs[current])};
    }else if(node.type.endsWith(".respondToWebhook")){
      return {status:data.status,body:data.body,path,visited};
    }
    visited.set(current,data);
    const next=workflowGraph.connections[current]?.main?.[output]??[];
    assert.equal(next.length,1,"Expected one outgoing edge at "+current);
    current=next[0].node;
  }
  assert.fail("No webhook response");
}

test("Caps message length before the classifier and rejects invalid comparison selections",()=>{
  const oversized=run(request("route",{answer_language:"vi",question:"x".repeat(1001)}));
  assert.equal(oversized.status,422);
  assert.equal(oversized.body.error.code,"QUESTION_TOO_LONG");
  assert.ok(!oversized.path.includes("Classify shopping intent"));
  for(const products of [[product(1),product(2,"Thun")],[product(1),product(1)],[1,2,3,4].map(n=>product(n))]){
    assert.equal(run(request("compare",{products})).status,400);
  }
});

test("Policy and obvious print-ordering questions return missing information without a model call",()=>{
  for(const input of [
    request("policy",{question:"What is the order policy?"}),
    request("route",{answer_language:"vi",question:"Đặt in như thế nào"}),
  ]){
    const r=run(input);
    assert.equal(r.status,200);
    assert.equal(r.body.intent,"policy");
    assert.match(r.body.answer,/unavailable|Chưa có thông tin/);
    assert.ok(r.path.includes("Policy source unavailable"));
    assert.ok(!r.path.includes("Classify shopping intent"));
  }
});

test("Routes recognised labels through their own lanes and rejects unsafe classifier output",()=>{
  for(const [intent,node] of [["product","Product details lane"],["compare","Compare selected products lane"],["policy","Policy source unavailable"],["outside","Decline outside scope"]]){
    const r=run(request("route"),{"Classify shopping intent":{intent}});
    assert.equal(r.body.intent,intent);
    assert.ok(r.path.includes(node));
    assert.ok(!r.path.includes("Grounded catalogue answer"));
  }
  for(const invalid of [{intent:"write_database"},{intent:"product",command:"untrusted"}]){
    const r=run(request("route"),{"Classify shopping intent":invalid});
    assert.equal(r.status,503);
    assert.equal(r.body.error.code,"INTENT_UNAVAILABLE");
  }
});

test("An authenticated Storefront compare payload bypasses intent routing and validates provenance",()=>{
  const p=product(1), payload=request("compare",{products:[p,product(2)]});
  const valid={contract_version:1,answer:"A grounded answer",candidate_product_ids:[p.product_id],evidence:[{product_id:p.product_id,product_version:1,field:"name"}]};
  const r=run(payload,{"Grounded catalogue answer":valid});
  assert.deepEqual(r.body,valid);
  assert.ok(!r.path.includes("Classify shopping intent"));
  assert.ok(!("private_note" in r.visited.get("Validate request").products[0].facts));
  const invalid={...valid,evidence:[{product_id:p.product_id,product_version:2,field:"name"}]};
  assert.equal(run(payload,{"Grounded catalogue answer":invalid}).status,502);
});

test("Suggestions run on a separate model branch and omit repeated questions",()=>{
  const requestData=request("suggest",{history:[{question:"What sizes are available?",answer:"S and M"}]});
  const result=run(requestData,{"Suggest follow-up questions":{suggestions:["What sizes are available?","What materials are available?"]}});
  assert.deepEqual(result.body,{suggestions:["What materials are available?"]});
  assert.ok(!result.path.includes("Grounded catalogue answer"));
  assert.ok(!result.path.includes("Classify shopping intent"));
  assert.equal(graph.active,false);
  assert.equal(nodes.get("Catalogue webhook").parameters.authentication,"headerAuth");
  assert.ok(graph.nodes.every(node=>!node.credentials));
});

const localGraph=JSON.parse(readFileSync(new URL("../integrations/n8n/weavelink-mfg04-copilot-local.json",import.meta.url),"utf8"));

test("Policy retrieval uses the requested index and returns only checked excerpt citations",()=>{
  const pinecone=localGraph.nodes.find(n=>n.name==="Retrieve Dony policy");
  assert.equal(pinecone.parameters.pineconeIndex.value,"weavelink-policy-classic");
  const embedding=localGraph.nodes.find(n=>n.name==="Policy query embeddings");
  assert.equal(embedding.parameters.model,"text-embedding-3-small");
  const user=request("policy",{question:"How do I order a sample?"});
  const stubs={
    "Retrieve Dony policy":[{document:{pageContent:"Review the digital design before approving a physical sample."}}],
    "Answer from Dony policy":{answer:"Review the digital design first.",sources:[1]},
  };
  const answer=run(user,stubs,localGraph);
  assert.deepEqual(answer.body,{intent:"policy",answer:"Review the digital design first.",sources:[1]});
  const ungrounded=run(user,{...stubs,"Answer from Dony policy":{answer:"Unsupported",sources:[9]}},localGraph);
  assert.match(ungrounded.body.answer,/unavailable/i);
  assert.deepEqual(ungrounded.body.sources,[]);
});

test("Policy branch skips the answer model on empty retrieval and skips Pinecone during intent classification",()=>{
  const empty=run(request("policy",{question:"Can I return a sample?"}),{"Retrieve Dony policy":[{}]},localGraph);
  assert.match(empty.body.answer,/unavailable/i);
  assert.ok(!empty.path.includes("Answer from Dony policy"));
  const routing=run(request("route"),{"Classify shopping intent":{intent:"policy"}},localGraph);
  assert.equal(routing.body.intent,"policy");
  assert.ok(!routing.path.includes("Retrieve Dony policy"));
});
