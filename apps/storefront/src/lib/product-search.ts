import {synonyms,popularity} from "./search-config.ts";
export function normalize(text:string) {return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replaceAll("đ","d").replace(/[^a-z0-9]+/g," ").trim();}
export function oneEdit(a:string,b:string) {
  if(Math.abs(a.length-b.length)>1)return false;
  let i=0,j=0,errors=0;
  while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue;}if(++errors>1)return false;if(a.length>=b.length)i++;if(b.length>=a.length)j++;}
  return errors+(a.length-i)+(b.length-j)<=1;
}
export type SearchProduct={product_id:string;sku:string;name:string;category:string;keywords:string|null;colors:string[];materials:string[];[key:string]:unknown};
type Field={type:string;label:string;weight:number;words:string[];phrases:Set<string>};
function fields(p:SearchProduct):Field[]{
  return [["sku",p.sku,12],["name",p.name,9],["category",p.category,7],["feature",p.keywords??"",6],...p.colors.map(c=>["colour",c,6]),...p.materials.map(m=>["material",m,5])].map(([type,label,weight])=>{
    const words=normalize(String(label)).split(" ").filter(Boolean),phrases=new Set<string>();
    for(let i=0;i<words.length;i++)for(let j=i+2;j<=words.length;j++)phrases.add(words.slice(i,j).join(""));
    return {type:String(type),label:String(label),weight:Number(weight),words,phrases};
  });
}
export function searchProducts<T extends SearchProduct>(products:T[],query:string) {
  const indexed=products.map(p=>({p,fields:fields(p)}));
  const known=new Set(indexed.flatMap(x=>x.fields.flatMap(f=>f.words)));
  const tokens=normalize(query).split(" ").filter(Boolean),full=normalize(query).replaceAll(" ","");
  const scored=indexed.flatMap(({p,fields})=>{
    let relevance=0;const reasons=new Map<string,{type:string;label:string}>();
    for(const token of tokens){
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
      if(!best)return [];relevance+=best;
      for(const f of fields){if(["colour","category","material","feature"].includes(f.type)&&f.label&&bestFields.some(b=>b===f))reasons.set(`${f.type}:${f.label}`,{type:f.type,label:f.label});}
      // Report catalogue attributes also matched in higher-weight name fields.
      for(const f of fields.filter(f=>["colour","category","material","feature"].includes(f.type)))if([token,...(synonyms[token]??[])].some(t=>normalize(f.label).includes(normalize(t))))reasons.set(`${f.type}:${f.label}`,{type:f.type,label:f.label});
    }
    const popular=Math.max(0,Math.min(1,popularity[p.sku]??0));
    return [{product:p,score:relevance*(1+.1*popular),popular,exactSku:!!full&&normalize(p.sku).replaceAll(" ","")===full,match_reasons:[...reasons.values()]}];
  });
  scored.sort((a,b)=>Number(b.exactSku)-Number(a.exactSku)||b.score-a.score||b.popular-a.popular||a.product.name.localeCompare(b.product.name,"vi")||a.product.product_id.localeCompare(b.product.product_id));
  const corrections=tokens.filter(t=>t.length>=4&&!known.has(t)).flatMap(t=>[...known].filter(w=>oneEdit(t,w))).slice(0,5);
  return {matches:scored,corrections:[...new Set(corrections)]};
}
