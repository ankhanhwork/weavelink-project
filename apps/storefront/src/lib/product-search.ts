import {synonyms,popularity} from "./search-config.ts";
export function normalize(text:string) {return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replaceAll("đ","d").replace(/[^a-z0-9]+/g," ").trim();}
export function oneEdit(a:string,b:string) {
  if(Math.abs(a.length-b.length)>1)return false;
  let i=0,j=0,errors=0;
  while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue;}if(++errors>1)return false;if(a.length>=b.length)i++;if(b.length>=a.length)j++;}
  return errors+(a.length-i)+(b.length-j)<=1;
}
// MFG-04 5.6.6 adds sub-category, industry, audience, style and size to the indexed fields.
export type SearchProduct={product_id:string;sku:string;name:string;category:string;keywords:string|null;colors:string[];materials:string[];subcategory?:string|null;industries?:string[];audience?:string|null;styles?:string[];sizes?:string[];[key:string]:unknown};
type Field={type:string;label:string;weight:number;words:string[];phrases:Set<string>};
const audienceLabel:Record<string,string>={unisex:"unisex nam nữ",male:"nam",female:"nữ"};
const reasonTypes=["colour","category","material","feature","subcategory","industry","audience","style"];
function fields(p:SearchProduct):Field[]{
  return [["sku",p.sku,12],["name",p.name,9],["category",p.category,7],["subcategory",p.subcategory??"",7],["feature",p.keywords??"",6],...p.colors.map(c=>["colour",c,6]),
    ...(p.industries??[]).map(i=>["industry",i,6]),...p.materials.map(m=>["material",m,5]),["audience",p.audience?audienceLabel[p.audience]??p.audience:"",5],
    ...(p.styles??[]).map(s=>["style",s,5]),...(p.sizes??[]).map(s=>["size",s,4])].map(([type,label,weight])=>{
    const words=normalize(String(label)).split(" ").filter(Boolean),phrases=new Set<string>();
    for(let i=0;i<words.length;i++)for(let j=i+2;j<=words.length;j++)phrases.add(words.slice(i,j).join(""));
    return {type:String(type),label:String(label),weight:Number(weight),words,phrases};
  });
}
function tokenScore(token:string,fields:Field[],known:Set<string>){
  let best=0,bestFields:Field[]=[];
  // Expansion is exactly one level; the original token remains an alternative.
  for(const term of [token,...(synonyms[token]??[])]){
    const words=normalize(term).split(" ");let score=0;const matched:Field[]=[];
    for(const word of words){
      let top=0,winner:Field|undefined;
      for(const f of fields){
        const factor=f.words.includes(word)?1:f.words.some(w=>w.startsWith(word))?.86:f.words.some(w=>w.includes(word))?.62:f.phrases.has(word)?.58:word.length>=4&&!known.has(word)&&f.words.some(w=>oneEdit(word,w))?.5:0;
        if(f.weight*factor>top){top=f.weight*factor;winner=f;}
      }
      if(!top){score=0;break;}score+=top;if(winner)matched.push(winner);
    }
    if(score>best){best=score;bestFields=matched;}
  }
  return {best,bestFields};
}
export function searchProducts<T extends SearchProduct>(products:T[],query:string) {
  const indexed=products.map(p=>({p,fields:fields(p)}));
  const known=new Set(indexed.flatMap(x=>x.fields.flatMap(f=>f.words)));
  const tokens=normalize(query).split(" ").filter(Boolean),full=normalize(query).replaceAll(" ","");
  const perProduct=indexed.map(x=>tokens.map(t=>tokenScore(t,x.fields,known)));
  // A token no product can match is reported back instead of emptying the results (MFG-04 5.3 rule 1).
  const ignored=tokens.filter((_,i)=>!perProduct.some(s=>s[i].best>0)),used=tokens.map((t,i)=>ignored.includes(t)?-1:i).filter(i=>i>=0);
  const scored=indexed.flatMap(({p,fields},k)=>{
    if(tokens.length&&!used.length)return [];
    let relevance=0;const reasons=new Map<string,{type:string;label:string}>();
    for(const i of used){
      const token=tokens[i],{best,bestFields}=perProduct[k][i];
      if(!best)return [];relevance+=best;
      for(const f of fields){if(reasonTypes.includes(f.type)&&f.label&&bestFields.some(b=>b===f))reasons.set(`${f.type}:${f.label}`,{type:f.type,label:f.label});}
      // Report catalogue attributes also matched in higher-weight name fields.
      for(const f of fields.filter(f=>reasonTypes.includes(f.type)&&f.label))if([token,...(synonyms[token]??[])].some(t=>normalize(f.label).includes(normalize(t))))reasons.set(`${f.type}:${f.label}`,{type:f.type,label:f.label});
    }
    const popular=Math.max(0,Math.min(1,popularity[p.sku]??0));
    return [{product:p,score:relevance*(1+.1*popular),popular,exactSku:!!full&&normalize(p.sku).replaceAll(" ","")===full,match_reasons:[...reasons.values()]}];
  });
  scored.sort((a,b)=>Number(b.exactSku)-Number(a.exactSku)||b.score-a.score||b.popular-a.popular||a.product.name.localeCompare(b.product.name,"vi")||a.product.product_id.localeCompare(b.product.product_id));
  const corrections=tokens.filter(t=>t.length>=4&&!known.has(t)).flatMap(t=>[...known].filter(w=>oneEdit(t,w))).slice(0,5);
  return {matches:scored,corrections:[...new Set(corrections)],ignored:used.length?ignored:[]};
}

/** MFG-04 FR-021 advisory intent: rank by catalogue-recognised tokens, weighting each token by how rare it is
 * so generic words ("áo", "đồng phục", "công ty") cannot outweigh the garment type the customer named.
 * Each distinctive term (matching at most a quarter of the catalogue) first reserves its best product, so a
 * request naming several garment types ("polo và thun") is not filled by one type alone. */
export function rankByIntent<T extends SearchProduct&{product_id:string}>(products:T[],question:string,limit:number){
  const scores=new Map<string,number>(),total=products.length,distinctive:{weight:number;best:string[]}[]=[];
  for(const term of new Set(normalize(question).split(" ").filter(t=>t.length>=2))){
    const matches=searchProducts(products,term).matches;
    if(!matches.length)continue;
    const weight=Math.log((total+1)/matches.length);
    for(const m of matches)scores.set(m.product.product_id,(scores.get(m.product.product_id)??0)+m.score*weight);
    if(matches.length*4<=total)distinctive.push({weight,best:[...matches].sort((a,b)=>b.score-a.score||a.product.product_id.localeCompare(b.product.product_id)).map(m=>m.product.product_id)});
  }
  const ranked=products.filter(p=>(scores.get(p.product_id)??0)>0).sort((a,b)=>(scores.get(b.product_id)??0)-(scores.get(a.product_id)??0)||a.product_id.localeCompare(b.product_id));
  const picked=new Set<string>();
  for(const term of distinctive.sort((a,b)=>b.weight-a.weight)){if(picked.size>=limit)break;const id=term.best.find(x=>!picked.has(x));if(id)picked.add(id);}
  for(const p of ranked){if(picked.size>=limit)break;picked.add(p.product_id);}
  return ranked.filter(p=>picked.has(p.product_id));
}
