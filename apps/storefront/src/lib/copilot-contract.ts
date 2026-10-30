import {normalize} from "./product-search.ts";
export const fallback="Chưa đủ dữ liệu, Dony sẽ liên hệ trực tiếp.";
export type FactProduct={product_id:string;product_version:number;branch:string;facts:Record<string,unknown>};
export type CopilotAnswer={contract_version:1;answer:string;candidate_product_ids:string[];evidence:{product_id:string;product_version:number;field:string}[]};
export function compareSelection(products:FactProduct[]) {
  return products.length>=2&&products.length<=4&&new Set(products.map(p=>p.product_id)).size===products.length&&new Set(products.map(p=>p.branch)).size===1;
}
export function validateAnswer(value:unknown,products:FactProduct[],limit:number):CopilotAnswer {
  const invalid=()=>{throw new Error("Invalid workflow response");};
  if(!value||typeof value!=="object"||Array.isArray(value))return invalid();
  const r=value as CopilotAnswer;
  if(Object.keys(r).some(k=>!["contract_version","answer","candidate_product_ids","evidence"].includes(k))||r.contract_version!==1||typeof r.answer!=="string"||!r.answer.trim()||r.answer.length>8000||!Array.isArray(r.candidate_product_ids)||r.candidate_product_ids.length>limit||new Set(r.candidate_product_ids).size!==r.candidate_product_ids.length||!Array.isArray(r.evidence)||r.evidence.length>100)return invalid();
  if(r.candidate_product_ids.some(id=>!products.some(p=>p.product_id===id)))return invalid();
  for(const e of r.evidence){if(!e||typeof e!=="object"||Object.keys(e).some(k=>!["product_id","product_version","field"].includes(k)))return invalid();const p=products.find(p=>p.product_id===e.product_id);if(!p||e.product_version!==p.product_version||typeof e.field!=="string"||!Object.hasOwn(p.facts,e.field)||p.facts[e.field]===null||p.facts[e.field]===undefined)return invalid();}
  if(r.answer!==fallback&&!r.evidence.length)return invalid();
  return r;
}
export function technicalAnswer(question:string,products:FactProduct[]):CopilotAnswer|null {
  const q=normalize(question);
  const rules:[RegExp,string][]=[[/breath|sweat|thoang|mo hoi/,"breathability"],[/wash|giat|ben mau/,"wash_durability"],[/wrinkle|nhan/,"wrinkle_resistance"],[/abrasion|mai mon/,"abrasion_resistance"]];
  const field=rules.find(([pattern])=>pattern.test(q))?.[1];
  if(!field&&/\b(print|printing|embroidery|in|theu)\b/.test(q)&&!/\b\d+\s*(days|weeks|ngay|tuan)\b/.test(q)){
    const lines:string[]=[],evidence:CopilotAnswer["evidence"]=[];
    const requested=/embroidery|theu/.test(q)?"Embroidery":/direct print/.test(q)?"Direct print":null;
    const multicolor=/multi.?colou?r|nhieu mau|da mau/.test(q),fine=/fine.?detail|chi tiet|net manh/.test(q);
    for(const p of products){
      const materials=p.facts.materials as {label:string}[]|undefined;
      const options=p.facts.print_methods as {method:Record<string,unknown>|null}[]|undefined;
      const methods=[...new Map((options??[]).filter(o=>o.method&&typeof o.method.name==="string").map(o=>[String(o.method!.name),o.method!])).values()];
      if(!materials?.length||!methods.length)return {contract_version:1,answer:fallback,candidate_product_ids:[],evidence:[]};
      for(const material of materials){
        const fits=(m:Record<string,unknown>)=>Array.isArray(m.compatible_materials_json)&&m.compatible_materials_json.includes(material.label)&&(!multicolor||m.multicolor_support===true)&&(!fine||m.fine_detail_support===true);
        const selected=requested?methods.find(m=>m.name===requested):methods[0];
        const alternative=methods.find(fits);
        if(selected&&fits(selected))lines.push(`${String(p.facts.name)} — ${material.label}: ${String(selected.name)} is supported${multicolor?" for multiple colours":""}${fine?" for fine detail":""}.`);
        else if((!selected&&requested)||(selected&&(Array.isArray(selected.incompatible_materials_json)&&selected.incompatible_materials_json.includes(material.label)||(multicolor&&selected.multicolor_support===false)||(fine&&selected.fine_detail_support===false)))){
          if(!alternative)return {contract_version:1,answer:fallback,candidate_product_ids:[],evidence:[]};
          lines.push(`${String(p.facts.name)} — ${material.label}: ${requested??String(selected?.name)} is not suitable or not offered in the saved product rules. Supported replacement: ${String(alternative.name)}.`);
        }else return {contract_version:1,answer:fallback,candidate_product_ids:[],evidence:[]};
      }
      evidence.push({product_id:p.product_id,product_version:p.product_version,field:"materials"},{product_id:p.product_id,product_version:p.product_version,field:"print_methods"});
    }
    return {contract_version:1,answer:lines.join("\n"),candidate_product_ids:[],evidence};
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
    return {contract_version:1,answer:lines.join("\n"),candidate_product_ids:[],evidence};
  }
  if(!field)return null;
  const lines:string[]=[],evidence:CopilotAnswer["evidence"]=[];
  for(const p of products){const materials=p.facts.materials as {label:string;profile:Record<string,unknown>|null}[]|undefined;
    if(!materials?.length||materials.some(m=>!m.profile?.[field]))return {contract_version:1,answer:fallback,candidate_product_ids:[],evidence:[]};
    for(const m of materials)lines.push(`${String(p.facts.name)} — ${m.label}: ${String(m.profile![field])}`);
    evidence.push({product_id:p.product_id,product_version:p.product_version,field:"materials"});
  }
  return {contract_version:1,answer:lines.join("\n"),candidate_product_ids:[],evidence};
}
