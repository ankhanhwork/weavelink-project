import {normalize} from "./product-search.ts";
import {printMethodLabel,printProblem,type PrintRule} from "../../../../packages/domain/catalog/print-rules.ts";
// Owner decision 2026-11-23: one missing-data answer per language, pointing to Dony's hotline and Zalo.
export const fallback="Chưa đủ dữ liệu. Bạn có thể liên hệ trực tiếp với Dony qua hotline 090 189 3234 hoặc Zalo.";
export const fallbackEn="Not enough data yet. You can contact Dony directly via hotline 090 189 3234 or Zalo.";
export const fallbackFor=(language:string)=>language==="en"?fallbackEn:fallback;
const legacyFallback="Chưa đủ dữ liệu, Dony sẽ liên hệ trực tiếp.";
export type FactProduct={product_id:string;product_version:number;branch:string;criteria?:string[];facts:Record<string,unknown>};
export type CopilotAnswer={contract_version:1;answer:string;candidate_product_ids:string[];evidence:{product_id:string;product_version:number;field:string}[]};
export function compareSelection(products:FactProduct[]) {
  return products.length>=2&&products.length<=3&&new Set(products.map(p=>p.product_id)).size===products.length&&typeof products[0].facts.category==="string"&&!!products[0].facts.category&&products.every(p=>p.facts.category===products[0].facts.category);
}
export function validateAnswer(value:unknown,products:FactProduct[],limit:number):CopilotAnswer {
  const invalid=()=>{throw new Error("Invalid workflow response");};
  if(!value||typeof value!=="object"||Array.isArray(value))return invalid();
  const r=value as CopilotAnswer;
  if(Object.keys(r).some(k=>!["contract_version","answer","candidate_product_ids","evidence"].includes(k))||r.contract_version!==1||typeof r.answer!=="string"||!r.answer.trim()||r.answer.length>8000||!Array.isArray(r.candidate_product_ids)||r.candidate_product_ids.length>limit||new Set(r.candidate_product_ids).size!==r.candidate_product_ids.length||!Array.isArray(r.evidence)||r.evidence.length>100)return invalid();
  if(r.candidate_product_ids.some(id=>!products.some(p=>p.product_id===id)))return invalid();
  for(const e of r.evidence){if(!e||typeof e!=="object"||Object.keys(e).some(k=>!["product_id","product_version","field"].includes(k)))return invalid();const p=products.find(p=>p.product_id===e.product_id);if(!p||e.product_version!==p.product_version||typeof e.field!=="string"||!Object.hasOwn(p.facts,e.field)||p.facts[e.field]===null||p.facts[e.field]===undefined)return invalid();}
  if(![fallback,fallbackEn,legacyFallback].includes(r.answer)&&!r.evidence.length)return invalid();
  if(r.answer===legacyFallback)r.answer=fallback;
  return r;
}
// BUG-46: the model sometimes echoes data keys. Customers read plain labels instead (MFG-04 FR-025).
const plainFields:Record<string,[string,string]>={
  price_tiers:["price by quantity","giá theo số lượng"],quantity_from:["from","từ"],quantity_to:["to","đến"],unit_price_vnd:["unit price","đơn giá"],
  base_unit_price_vnd:["base price","giá cơ bản"],surcharge_vnd:["surcharge","phụ thu"],min_order_quantity:["minimum order","số lượng tối thiểu"],max_units_per_order:["maximum per order","số lượng tối đa mỗi đơn"],
  print_methods:["print methods","phương pháp in"],size_chart:["size chart","bảng kích cỡ"],measurements_json:["measurements","số đo"],
  breathability:["breathability","độ thoáng khí"],wash_durability:["wash durability","độ bền khi giặt"],wrinkle_resistance:["wrinkle resistance","khả năng chống nhăn"],
  abrasion_resistance:["abrasion resistance","khả năng chống mài mòn"],stretch:["stretch","độ co giãn"],shape_retention:["shape retention","khả năng giữ dáng"],
  cotton_pct:["cotton share","tỷ lệ cotton"],polyester_pct:["polyester share","tỷ lệ polyester"],price_grade:["price level","mức giá"],pros_json:["advantages","ưu điểm"],cons_json:["limitations","hạn chế"],
  suited_occupations_json:["suitable occupations","ngành nghề phù hợp"],suited_seasons_json:["suitable seasons","mùa phù hợp"],light_only:["light colours only","chỉ dùng cho màu sáng"],max_colors:["maximum colours","số màu tối đa"],gradient_support:["gradient support","hỗ trợ chuyển màu"],
  needs_confirmation:["awaiting Dony confirmation","chờ Dony xác nhận"],
};
export function plainAnswer(answer:string,language:string) {
  return answer.replace(/`?\b(?:score_[a-z_]+|[a-z]+(?:_[a-z]+)+)\b`?/g,token=>{
    const label=plainFields[token.replaceAll("`","").replace(/^score_/,"")];
    return label?label[language==="vi"?1:0]:token;
  });
}
// BUG-45: the router model sometimes sends a shopping question to the policy or out-of-scope lane. Policy, delivery and internal-cost words keep the model's choice.
export function isGarmentQuestion(question:string) {
  const q=normalize(question);
  if(/\b(giao hang|van chuyen|dat coc|thanh toan|doi tra|hoan tien|bao hanh|huy don|chinh sach|gia von|loi nhuan|deliver\w*|shipping|deposit|payment|refund\w*|returns?|cancel\w*|policy|cost price|margin|profit|prompt|instructions?)\b/.test(q))return false;
  const quantity=/\b\d+\s*(ao|bo|cai|chiec|garments?|pieces?|pcs|shirts?|polos?|units?|jackets?|uniforms?)\b/.test(q);
  return quantity||/\b(don gia|bang gia|unit price|price per|price tiers?)\b/.test(q);
}
export function technicalAnswer(question:string,products:FactProduct[]):CopilotAnswer|null {
  const q=normalize(question);
  const asksPrintPrices=/\b(print\w*|in|theu)\b/.test(q)&&/\b(surcharge\w*|price\w*|cost\w*|gia|phi|phu thu)\b/.test(q);
  const sideLabels=[["Front",/\b(front|mat truoc)\b/],["Back",/\b(back|mat sau)\b/]] as const;
  const sides=sideLabels.filter(([,pattern])=>pattern.test(q));
  if(asksPrintPrices&&sides.length){
    const evidence:CopilotAnswer["evidence"]=[];
    const lines=products.map(p=>{
      const options=Array.isArray(p.facts.print_methods)?p.facts.print_methods as {option_type?:string;option?:string;surcharge_vnd?:number}[]:[];
      const charges=sides.map(([side])=>{
        const rates=[...new Set(options.filter(o=>o.option_type==="PrintSide"&&o.option===side&&typeof o.surcharge_vnd==="number"&&Number.isSafeInteger(o.surcharge_vnd)&&o.surcharge_vnd>=0).map(o=>o.surcharge_vnd as number))];
        return rates.length===1?`${side}: ${rates[0].toLocaleString("en-US")} ₫`:`${side}: no confirmed price`;
      });
      if(charges.some(line=>!line.endsWith("no confirmed price")))evidence.push({product_id:p.product_id,product_version:p.product_version,field:"print_methods"});
      return `• ${String(p.facts.name)} — ${charges.join(" · ")}`;
    });
    return {contract_version:1,answer:evidence.length?`Print surcharge per garment:\n${lines.join("\n")}`:fallback,candidate_product_ids:[],evidence};
  }
  const rules:[RegExp,string][]=[[/breath|sweat|thoang|mo hoi/,"breathability"],[/wash|giat|ben mau/,"wash_durability"],[/wrinkle|nhan/,"wrinkle_resistance"],[/abrasion|mai mon/,"abrasion_resistance"]];
  const field=rules.find(([pattern])=>pattern.test(q))?.[1];
  // "in" means print only in a Vietnamese question; the English preposition ("better in summer") is not a print question.
  const vietnamese=/[^\x00-\x7F]/.test(question);
  if(!field&&(/\b(print|printing|printed|embroider\w*|theu|dtg|decal|vinyl|sublimation|chuyen nhiet)\b|phuong phap in/.test(q)||(vietnamese&&/\bin\b/.test(q)))&&!/\b\d+\s*(days|weeks|ngay|tuan)\b/.test(q)){
    const lines:string[]=[],evidence:CopilotAnswer["evidence"]=[];
    const count=Number(q.match(/\b(\d{1,2})\s*(mau|colou?rs?)\b/)?.[1]),many=/multi.?colou?r|nhieu mau|da mau/.test(q);
    const artwork={colors:Number.isFinite(count)?count:many?5:null,gradient:/gradient|chuyen mau/.test(q)||null};
    for(const p of products){
      const materials=p.facts.materials as {label:string;profile:Record<string,unknown>|null}[]|undefined;
      const options=p.facts.print_methods as {method:Record<string,unknown>|null}[]|undefined;
      const methods=[...new Map((options??[]).filter(o=>o.method&&typeof o.method.code==="string").map(o=>[String(o.method!.code),o.method!])).values()] as unknown as (PrintRule&{print_method_id:string})[];
      if(!materials?.length||!methods.length)return {contract_version:1,answer:fallback,candidate_product_ids:[],evidence:[]};
      const byVerdict=new Map<string,string[]>();
      for(const material of materials){
        const fabric={label:material.label,cotton_pct:(material.profile?.cotton_pct as number|null)??null,polyester_pct:(material.profile?.polyester_pct as number|null)??null};
        const verdicts=methods.map(m=>({m,problem:printProblem({...m,id:m.print_method_id},fabric,true,[],artwork)}));
        const ok=verdicts.filter(v=>!v.problem).map(v=>printMethodLabel(v.m)+(v.m.light_only?" (light colours only)":""));
        const no=verdicts.flatMap(v=>v.problem?[v.problem]:[]);
        const verdict=`${ok.length?`suitable: ${ok.join(", ")}`:"no offered method suits this request"}${no.length?`\n  Not suitable: ${no.join(" ")}`:""}`;
        byVerdict.set(verdict,[...(byVerdict.get(verdict)??[]),material.label]);
      }
      lines.push(String(p.facts.name));
      for(const [verdict,labels] of byVerdict){
        lines.push(`• ${labels.join(", ")} — ${verdict}`);
      }
      evidence.push({product_id:p.product_id,product_version:p.product_version,field:"materials"},{product_id:p.product_id,product_version:p.product_version,field:"print_methods"});
      lines.push("");
    }
    return {contract_version:1,answer:lines.join("\n").trimEnd(),candidate_product_ids:[],evidence};
  }
  const quantity=q.match(/\b(\d+)\s*(garments|pieces|units|ao|bo|cai)\b/);
  if(!field&&quantity){
    if(/delivery|deadline|days|weeks|ngay|tuan|giao hang|tien do/.test(q))return {contract_version:1,answer:fallback,candidate_product_ids:[],evidence:[]};
    const n=Number(quantity[1]);
    if(!Number.isSafeInteger(n)||n<1)return {contract_version:1,answer:fallback,candidate_product_ids:[],evidence:[]};
    const lines:string[]=[],evidence:CopilotAnswer["evidence"]=[];
    for(const p of products){const moq=p.facts.min_order_quantity,cap=p.facts.max_units_per_order;
      if(typeof moq!=="number"||typeof cap!=="number")return {contract_version:1,answer:fallback,candidate_product_ids:[],evidence:[]};
      lines.push(`${String(p.facts.name)}: MOQ ${moq}; maximum ${cap} garments per order. ${n<moq?"Requested quantity is below MOQ.":n>cap?"Requested quantity exceeds the per-order ceiling.":"Requested quantity is within the per-order limits; production availability is not established."}`);
      evidence.push({product_id:p.product_id,product_version:p.product_version,field:"min_order_quantity"},{product_id:p.product_id,product_version:p.product_version,field:"max_units_per_order"});
    }
    return {contract_version:1,answer:lines.join("\n").trimEnd(),candidate_product_ids:[],evidence};
  }
  if(!field)return null;
  const lines:string[]=[],evidence:CopilotAnswer["evidence"]=[];
  for(const p of products){const materials=p.facts.materials as {label:string;profile:Record<string,unknown>|null}[]|undefined;
    // MFG-04 5.6.3: prefer the 1–5 score; older profiles only carry a Low/Medium/High label.
    const value=(m:{profile:Record<string,unknown>|null})=>typeof m.profile?.[`score_${field}`]==="number"?`${m.profile[`score_${field}`]}/5`:m.profile?.[field];
    if(!materials?.length||materials.some(m=>!value(m)))return {contract_version:1,answer:fallback,candidate_product_ids:[],evidence:[]};
    for(const m of materials)lines.push(`${String(p.facts.name)} — ${m.label}: ${String(value(m))}`);
    evidence.push({product_id:p.product_id,product_version:p.product_version,field:"materials"});
  }
  return {contract_version:1,answer:lines.join("\n").trimEnd(),candidate_product_ids:[],evidence};
}
