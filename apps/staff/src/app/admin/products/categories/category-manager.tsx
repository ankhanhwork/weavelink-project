"use client";
import {useEffect,useState} from "react";
type Category={code:string;parent_code:string|null;name_vi:string;name_en:string;sort_order:number;compare_group:string|null;price_key:string|null;products:number};
type Group={code:string;name_vi:string;name_en:string};
type Draft=Omit<Category,"products">;
const PRICE:Record<string,string>={tee:"T-shirt / polo",shirt:"Shirt",jacket:"Jacket",ppe_top:"Protective top",ppe_set:"Protective set",trousers:"Trousers",headwear:"Headwear"};
// A readable code from the English name; Staff can still change it before creating.
const slug=(s:string)=>{const c=s.normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/đ/gi,"d").toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"").slice(0,40);return /^[a-z]/.test(c)?c:c?"c_"+c.slice(0,38):"";};
console.assert(slug("Polo shirt, long sleeve")==="polo_shirt_long_sleeve"&&slug("3D tee")==="c_3d_tee","category slug self-check");
export function CategoryManager(){
  const [data,setData]=useState<{categories:Category[];compare_groups:Group[]}>(),[error,setError]=useState(""),[fields,setFields]=useState<Record<string,string>>({}),[busy,setBusy]=useState(false);
  const [edit,setEdit]=useState<Draft|null>(null),[adding,setAdding]=useState<Draft&{auto:boolean}|null>(null);
  useEffect(()=>{fetch("/api/admin/categories",{cache:"no-store"}).then(async r=>{const b=await r.json();if(!r.ok)throw new Error(`${b.error.code}: ${b.error.message}`);setData(b);}).catch(e=>setError(e.message));},[]);
  async function save(action:"create"|"update",d:Draft){
    if(busy)return;setBusy(true);setError("");setFields({});
    try{const r=await fetch("/api/admin/categories",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,code:d.code,parent_code:d.parent_code,name_vi:d.name_vi,name_en:d.name_en,sort_order:d.sort_order,compare_group:d.compare_group,price_key:d.price_key})});
      const b=await r.json();if(!r.ok){setFields(b.error.field_errors??{});throw new Error(b.error.message);}setData(b);setEdit(null);setAdding(null);}
    catch(e){setError(e instanceof Error?e.message:"Save failed.");}finally{setBusy(false);}
  }
  if(!data)return <section className="products-v2"><p role={error?"alert":"status"}>{error||"Loading categories…"}</p></section>;
  const tops=data.categories.filter(c=>c.parent_code===null),groupName=(g:string|null)=>data.compare_groups.find(x=>x.code===g)?.name_en??"—";
  const fe=(k:string)=>fields[k]?<span className="field-error" role="alert">{fields[k]}</span>:null;
  const form=(d:Draft,set:(d:Draft)=>void,isNew:boolean,onCancel:()=>void,auto?:boolean)=><form className="cat-form" onSubmit={e=>{e.preventDefault();void save(isNew?"create":"update",d);}}>
    <label>Name (Vietnamese)<input required maxLength={120} value={d.name_vi} onChange={e=>set({...d,name_vi:e.target.value})}/>{fe("name_vi")}</label>
    <label>Name (English)<input required maxLength={120} value={d.name_en} onChange={e=>set({...d,name_en:e.target.value,...(isNew&&auto?{code:slug(e.target.value)}:{})})}/>{fe("name_en")}</label>
    <label>Code{isNew?<input required pattern="[a-z][a-z0-9_]{1,39}" value={d.code} onChange={e=>{set({...d,code:e.target.value});if(adding)setAdding({...adding,...d,code:e.target.value,auto:false});}}/>:<input value={d.code} disabled/>}<small>{isNew?"Lowercase letters, digits, underscores. Cannot be changed later.":"Fixed"}</small>{fe("code")}</label>
    <label>Order<input type="number" min={0} max={999} value={d.sort_order} onChange={e=>set({...d,sort_order:e.target.valueAsNumber||0})}/>{fe("sort_order")}</label>
    {d.parent_code!==null&&<><label>Compare group<select required value={d.compare_group??""} onChange={e=>set({...d,compare_group:e.target.value||null})}><option value="">Select</option>{data.compare_groups.map(g=><option key={g.code} value={g.code}>{g.name_en}</option>)}</select>{fe("compare_group")}</label>
      <label>Reference price group<select value={d.price_key??""} onChange={e=>set({...d,price_key:e.target.value||null})}><option value="">None</option>{Object.entries(PRICE).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>{fe("price_key")}</label></>}
    <div className="cat-form-actions"><button type="button" onClick={onCancel}>Cancel</button><button type="submit" className="pe-primary" disabled={busy}>{busy?"Saving…":isNew?"Create":"Save"}</button></div></form>;
  const startAdd=(parent:string|null)=>{const siblings=data.categories.filter(c=>c.parent_code===parent);setEdit(null);setFields({});setAdding({code:"",parent_code:parent,name_vi:"",name_en:"",sort_order:Math.max(0,...siblings.map(c=>c.sort_order))+1,compare_group:parent?siblings[0]?.compare_group??null:null,price_key:parent?siblings[0]?.price_key??null:null,auto:true});};
  const adder=(parent:string|null)=>adding&&adding.parent_code===parent?form(adding,d=>setAdding({...d,auto:adding.auto}),true,()=>setAdding(null),adding.auto):null;
  return <section className="products-v2 cat-page">
    <div className="pl-heading"><div className="admin-intro"><p className="admin-eyebrow">Catalog / <a href="/admin/products">Products</a> / <strong>Categories</strong></p><h1>Categories</h1><p>Top-level categories group sub-categories in the storefront menu. Products choose a sub-category; its compare group decides which products can be compared.</p></div><button type="button" className="admin-primary-link" onClick={()=>startAdd(null)}><span aria-hidden="true">+</span> Add category</button></div>
    {error&&<p className="admin-message" role="alert">{error}</p>}
    <p className="pe-hint">Codes stay fixed and categories are not deleted, because products, model photos and print rules refer to them. A new sub-category has no Try on photos or machine print-area proposal until those are prepared.</p>
    {adder(null)}
    {tops.map(top=><article className="pe-card cat-card" key={top.code}>
      {edit?.code===top.code?form(edit,setEdit,false,()=>setEdit(null)):<header className="cat-head"><div><h2>{top.name_en}</h2><p>{top.name_vi} · <code>{top.code}</code> · order {top.sort_order}</p></div><div><button type="button" onClick={()=>{setAdding(null);setFields({});setEdit(top);}}>Edit</button><button type="button" onClick={()=>startAdd(top.code)}>+ Add sub-category</button></div></header>}
      <div className="cat-table-wrap" role="region" aria-label={top.name_en} tabIndex={0}>
      <table className="admin-table cat-table"><thead><tr><th scope="col">Sub-category</th><th scope="col">Code</th><th scope="col">Compare group</th><th scope="col">Price group</th><th scope="col" className="num">Products</th><th scope="col" className="num">Order</th><th scope="col"><span className="visually-hidden">Actions</span></th></tr></thead><tbody>
        {data.categories.filter(c=>c.parent_code===top.code).map(c=>edit?.code===c.code?<tr key={c.code}><td colSpan={7}>{form(edit,setEdit,false,()=>setEdit(null))}</td></tr>:<tr key={c.code}><td><strong>{c.name_en}</strong><small>{c.name_vi}</small></td><td><code>{c.code}</code></td><td>{groupName(c.compare_group)}</td><td>{c.price_key?PRICE[c.price_key]:"—"}</td><td className="num">{c.products}</td><td className="num">{c.sort_order}</td><td><button type="button" onClick={()=>{setAdding(null);setFields({});setEdit(c);}}>Edit</button></td></tr>)}
      </tbody></table></div>
      {adder(top.code)}
    </article>)}
  </section>;
}
