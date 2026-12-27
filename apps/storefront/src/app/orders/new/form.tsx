"use client";
import {DateField} from "../merge/date-field";
import {earliestNeededBy} from "../../../../../../packages/domain/production/batch";
import {Icon} from "@weavelink/auth/icon";
import {Problem} from "../../problem";
import {CheckoutHeader,vnd} from "../checkout";
import {sampleRequiredFrom} from "../../../../../../packages/domain/orders/model.ts";
import {useEffect,useState} from "react";
import type {FormEvent,InputHTMLAttributes} from "react";
import {CheckoutJourney} from "./journey";
import {UnitCombobox} from "./unit-combobox";
import {useDesignFiles,type ProductFiles} from "./design-files";
import {DesignFiles,DesignSpec,type DesignSpecData} from "@weavelink/auth/order-parts";
import {currentCheckoutJourney} from "../../../lib/design-journey-client";
import {buyerLabel,sizesLabel} from "../../../lib/order-format";
import {addressErrors,buyerInputErrors,buyerTypes,cleanPhone,cleanTaxId,fullAddress} from "../../../../../../packages/domain/orders/buyer-input";
import {findUnit,provinces,splitAddress,wardsOf} from "../../../../../../packages/domain/address/units";

type Details=Record<string,any>;
import {printProblem,type Fabric,type PrintRule} from "../../../../../../packages/domain/catalog/print-rules";
type Choices={materials:string[];colors:string[];material_colors:Record<string,string[]>;fabrics:Fabric[];light_colors:string[];overrides:Parameters<typeof printProblem>[3];methods:(PrintRule&{sides:string[]})[]};
type Priced={surcharge_vnd:number};
type Product=ProductFiles&{tiers?:{from:number;to:number|null;unit_price_vnd:number}[];materials?:({label:string}&Priced)[];options?:({type:string;value:string;print_method_id:string|null}&Priced)[];shipping_vnd?:number|null;design_fee_vnd?:number;choices?:Choices|null;print_method_id?:string|null;spec?:DesignSpecData|null;product_id:string;name:string;color?:string|null;material?:string|null;image_url?:string|null;sizes:string[];min_order_quantity:number;max_units_per_order:number;default_buyer_type?:string|null;prints?:{side:string}[];source_design_request_id?:string|null;estimated_quantity?:number|null;last_order_details?:Details|null;account:{full_name:string;email:string}};
type Props={designId:string;orderId?:string;quoteId?:string;trackingEnabled?:boolean};
// QA #12: customers read a plain sentence; the error code stays in the API response for support.
const friendly:Record<string,string>={INCOMPATIBLE_PRINT_METHOD:"This print method does not work with the selected fabric and colour. Choose another combination.",COLOUR_NOT_ON_FABRIC:"This colour is not offered on the selected fabric. Choose another colour.",DESIGN_OPTIONS_INVALID:"This product does not offer that print method on the selected side. Choose another combination.",REVISED_DESIGN_REQUIRED:"Save a changed design before requesting its replacement sample quote.",REVISION_QUOTE_PENDING:"A revision quote is already pending. Open that quote from your order.",DESIGN_FEE_ORDER_PENDING:"This design's service fee is on another order that has not started production yet. Finish or cancel that order first.",INVALID_INPUT:"Some details are missing or invalid. Check the highlighted fields.",MOQ_NOT_MET:"The total quantity is below the minimum order for this product.",CAPACITY_EXCEEDED:"The total quantity is above the maximum for one order.",DESIGN_UNAVAILABLE:"This saved design can no longer be ordered. Choose a current saved design.",NOT_FOUND:"This saved design can no longer be ordered. Choose a current saved design.",RATE_LIMITED:"Too many requests. Please wait a moment and try again.",AUTHENTICATION_REQUIRED:"Your session has ended. Please sign in again."};
const problem=(code?:string)=>friendly[code??""]??"We couldn't calculate your quote. Please try again.";
class QuoteError extends Error{fields:Record<string,string>;constructor(message:string,fields:Record<string,string>={}){super(message);this.fields=fields;}}
async function requestQuote(body:Details,journey:string|null){
  const r=await fetch("/api/orders/quote",{method:"POST",headers:{"content-type":"application/json","Idempotency-Key":crypto.randomUUID(),...(journey?{"X-WeaveLink-Journey":journey}:{})},body:JSON.stringify(body)}),b=await r.json();
  if(!r.ok)throw new QuoteError(problem(b.error?.code),b.error?.field_errors??{});
  // Back from the quote reopens this form with the quote's own inputs instead of an empty one.
  const here=new URL(location.href);here.searchParams.set("quote_id",b.quote_id);history.replaceState(history.state,"",here);
  const keep=journey?`&journey_id=${encodeURIComponent(journey)}`:"";
  location.assign(b.batch_eligible?`/orders/merge?design_id=${b.design_id}&quote_id=${b.quote_id}${keep}`:`/orders/summary?quote_id=${b.quote_id}${keep}`);
}

const sideName:Record<string,string>={Back:"Back view",LeftSleeve:"Left sleeve",RightSleeve:"Right sleeve"};
const draftKey=(designId:string)=>`order-draft:${designId}`;

export function CreateOrder({designId,orderId,quoteId,trackingEnabled=false}:Props){
  const [product,setProduct]=useState<Product|null>(null),[existing,setExisting]=useState<Details|null>(null),[draftReady,setDraftReady]=useState(!quoteId),[error,setError]=useState("");
  useEffect(()=>{fetch(`/api/orders/new?design_id=${designId}`,{cache:"no-store"}).then(async r=>{const b=await r.json();if(!r.ok)throw Error(problem(b.error?.code));return b.design;}).then(setProduct).catch(e=>setError(e instanceof TypeError?problem():e.message));},[designId]);
  // Back from "Edit design": restore what had been typed.
  useEffect(()=>{const kept=sessionStorage.getItem(draftKey(designId));if(kept&&!orderId&&!quoteId){sessionStorage.removeItem(draftKey(designId));setExisting(JSON.parse(kept));}},[quoteId,orderId,designId]);
  useEffect(()=>{if(orderId)fetch(`/api/orders/${orderId}`,{cache:"no-store"}).then(async r=>{const b=await r.json();if(!r.ok)throw Error(b.error?.message??"Order unavailable.");setExisting(b.order);}).catch(e=>setError(e.message));},[orderId]);
  // S33 #10: "Edit" reopens this form with the quote's own inputs; an expired or foreign quote just leaves it blank.
  useEffect(()=>{if(quoteId&&!orderId)fetch(`/api/orders/quote/${quoteId}`,{cache:"no-store"}).then(async r=>{const b=await r.json();if(r.ok&&b.quote.request_json?.design_id===designId)setExisting(b.quote.request_json);}).catch(()=>{}).finally(()=>setDraftReady(true));},[quoteId,orderId,designId]);
  const ready=product&&(!orderId||existing)&&draftReady;
  useEffect(()=>{if(ready&&location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView();},[ready]);
  if(!ready)return <main className="order-create"><p role={error?"alert":"status"}>{error||"Loading saved design and current catalog rules…"}</p></main>;
  return <main className="orders-page order-create checkout">{trackingEnabled&&!orderId&&<CheckoutJourney productId={product.product_id} designId={designId}/>}
    <CheckoutHeader title={orderId?"Request a revised sample quote":"Create order"}>{orderId?"The quantities, buyer and delivery details of your order stay the same. Only the design changes.":"Set quantities and details, then see your price. Fields marked * are required."}</CheckoutHeader>
    {orderId?<RevisionQuote product={product} order={existing!} designId={designId} orderId={orderId}/>:<OrderForm product={product} draft={existing} designId={designId} trackingEnabled={trackingEnabled}/>}</main>;
}

// A sample revision cannot change the order snapshot, so there is nothing to fill in.
function RevisionQuote({product,order:o,designId,orderId}:{product:Product;order:Details;designId:string;orderId:string}){
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),design=useDesignFiles(product);
  async function submit(){
    setBusy(true);setError("");
    const same=["recipient_name","phone","address_line","ward","province","country","buyer_type","buyer_legal_name","buyer_tax_id","billing_address"];
    try{await requestQuote({...await design.upload(),design_id:designId,order_id:orderId,...Object.fromEntries(same.map(k=>[k,o[k]])),size_quantities:Object.fromEntries(product.sizes.map(s=>[s,Number(o.size_quantities?.[s]??0)]))},null);}
    catch(e){setError(e instanceof QuoteError?e.message:e instanceof Error&&!(e instanceof TypeError)?e.message:problem());setBusy(false);}
  }
  return <section className="order-card quote-summary"><dl className="order-facts quote-facts"><div><dt>Product</dt><dd>{product.name}</dd></div><div><dt>Quantities</dt><dd>{sizesLabel(o.size_quantities)}</dd></div><div><dt>Buyer</dt><dd>{o.buyer_legal_name} · {buyerLabel(o.buyer_type)}</dd></div><div><dt>Recipient</dt><dd>{o.recipient_name} · {o.phone}</dd></div><div><dt>Delivery address</dt><dd>{fullAddress(o)}</dd></div></dl>
    <DesignSpec spec={product?.spec}/><DesignFiles {...design.files}/><p className="order-quote-hint">These files are saved with your order. Editing the design in My designs later does not change the order.</p>
      {design.error&&<p role="alert" className="order-quote-error">{design.error} <button type="button" className="order-link" onClick={design.retry}>Try again</button></p>}
    <button type="button" className="order-primary" disabled={busy||design.creating} onClick={submit}>{busy?"Calculating…":"Get quote"}</button>{error&&<Problem className="order-quote-error" text={error}/>}</section>;
}

const legalKeys=["buyer_legal_name","buyer_tax_id","billing_province","billing_ward","billing_street","signer_position"];
// Both addresses use the same three fields: province and ward side by side, then the street.
const deliveryNames={province:"province",ward:"ward",address_line:"address_line"},billingNames={province:"billing_province",ward:"billing_ward",address_line:"billing_street"};
const billingOf=(v:Record<string,string>)=>({province:v.billing_province,ward:v.billing_ward,address_line:v.billing_street});
function start(product:Product,draft:Details|null){
  const saved:Details=draft??product.last_order_details??{},savedType=draft?.buyer_type??product.default_buyer_type??"",type=buyerTypes.includes(savedType)?savedType:"";
  // Legal details belong to one buyer type; another type starts blank.
  const legal=(t:string):Record<string,string>=>{const own=t===savedType?saved:{},billing=splitAddress(own.billing_address??"");return {buyer_legal_name:own.buyer_legal_name||(t==="Individual"?product.account.full_name:""),buyer_tax_id:own.buyer_tax_id??"",billing_province:billing.province,billing_ward:billing.ward,billing_street:billing.address_line,signer_position:own.signer_position??""};};
  const province=findUnit(provinces,saved.province??"")??"",ward=findUnit(wardsOf(province),saved.ward??"")??"";
  // Orders before 2026-12-18 only kept the recipient's phone.
  const values:Record<string,string>={...legal(type),contact_phone:saved.contact_phone||saved.phone||"",contact_email:saved.contact_email||product.account.email,province,ward,address_line:saved.address_line??"",recipient_name:saved.recipient_name??"",phone:saved.phone??""};
  const self=type==="BusinessBuyer"?product.account.full_name:values.buyer_legal_name;
  return {type,values,legal,billingSame:(t:string)=>t===savedType&&saved.billing_address?saved.billing_address===fullAddress(saved):t==="Individual",recipientSame:!saved.recipient_name||(saved.recipient_name===self&&saved.phone===values.contact_phone)};
}

function OrderForm({product,draft,designId,trackingEnabled}:{product:Product;draft:Details|null;designId:string;trackingEnabled:boolean}){
  const [initial]=useState(()=>start(product,draft)),prefilled=!!(draft??product.last_order_details);
  const [type,setType]=useState(initial.type),[v,setV]=useState(initial.values),[billingSame,setBillingSame]=useState(initial.billingSame(initial.type)),[recipientSame,setRecipientSame]=useState(initial.recipientSame);
  const [sizes,setSizes]=useState<Record<string,string>>(()=>Object.fromEntries(product.sizes.map(s=>[s,String(draft?.size_quantities?.[s]||"")]))),[sample,setSample]=useState(draft?.sample_requested===true);
  // Only a date from this draft or quote is kept, never one from an older order.
  const [neededBy,setNeededBy]=useState(()=>String(draft?.needed_by??""));
  const [touched,setTouched]=useState<string[]>([]),[submitted,setSubmitted]=useState(false),[server,setServer]=useState<Record<string,string>>({}),[error,setError]=useState(""),[busy,setBusy]=useState(false);
  const design=useDesignFiles(product);
  // Prefilled from the design; the Customer may change them, and only what differs is sent.
  const designed={material:product.material??"",color:product.color??"",print_method:product.print_method_id??""};
  // Printed sides come from the design itself; changing them means editing the design.
  const sides=[...new Set([...(product.spec?.sides??[]),...(product.prints??[]).map(p=>p.side)])];
  const [chosen,setChosen]=useState(()=>({material:String(draft?.material??designed.material),color:String(draft?.color??designed.color),print_method:String(draft?.print_method??designed.print_method)}));
  const options=product.choices,shades=(material:string)=>options?.material_colors[material]?.length?options.material_colors[material]:options?.colors??[];
  const changes={...(chosen.material!==designed.material?{material:chosen.material}:{}),...(chosen.color!==designed.color?{color:chosen.color}:{}),...(chosen.print_method!==designed.print_method?{print_method:chosen.print_method}:{})};
  const company=type==="BusinessBuyer",min=product.min_order_quantity,max=product.max_units_per_order,qty=product.sizes.reduce((n,s)=>n+Number(sizes[s]||0),0);
  const sampleFrom=sampleRequiredFrom(type);
  const self=company?product.account.full_name:v.buyer_legal_name;

  const body={design_id:designId,country:"VN",buyer_type:type,buyer_legal_name:v.buyer_legal_name.trim(),buyer_tax_id:company?cleanTaxId(v.buyer_tax_id):"",billing_address:fullAddress(billingSame?v:billingOf(v)),...(company?{signer_position:v.signer_position.trim()}:{}),
    contact_phone:cleanPhone(v.contact_phone),contact_email:v.contact_email.trim(),recipient_name:(recipientSame?self:v.recipient_name).trim(),phone:cleanPhone(recipientSame?v.contact_phone:v.phone),address_line:v.address_line.trim(),ward:v.ward,province:v.province,
    ...changes,...(neededBy?{needed_by:neededBy}:{}),sample_requested:sample&&qty<sampleFrom,size_quantities:Object.fromEntries(product.sizes.map(s=>[s,Number(sizes[s]||0)]))};
  const errors:Record<string,string>={...buyerInputErrors(body),...server};
  const earliest=earliestNeededBy(sample||qty>=sampleFrom),tooSoon=!!neededBy&&neededBy<earliest;
  if(!neededBy)errors.needed_by="Enter the date you need the garments.";
  else if(tooSoon)errors.needed_by=`The earliest date you can choose is ${earliest.split("-").reverse().join("/")}. Need it sooner? Contact Dony directly.`;
  const invalidSizes=product.sizes.some(s=>!/^\d{0,5}$/.test(sizes[s])||Number(sizes[s])>10000);
  if(invalidSizes)errors.sizes="Enter whole numbers only.";
  else if(qty<min)errors.sizes=`Add ${min-qty} more pieces to reach the minimum of ${min}.`;
  else if(qty>max)errors.sizes=`The maximum is ${max} pieces per order.`;
  // Copied values show their error once, at the field the customer actually fills in.
  if(!billingSame)for(const [part,message] of Object.entries(addressErrors(billingOf(v))))errors[billingNames[part as keyof typeof billingNames]]=message;
  if(errors.billing_address){const street=billingSame?"address_line":"billing_street";if(body.billing_address.length>250)errors[street]??="Shorten the street address.";delete errors.billing_address;}
  if(recipientSame){delete errors.phone;if(errors.recipient_name&&!errors.buyer_legal_name)errors.buyer_legal_name=errors.recipient_name;delete errors.recipient_name;}
  const shown=(name:string)=>(submitted||touched.includes(name)||server[name])?errors[name]:undefined;
  const touch=(name:string)=>setTouched(t=>t.includes(name)?t:[...t,name]);
  const set=(next:Record<string,string>)=>{setV(old=>({...old,...next}));setServer(old=>Object.fromEntries(Object.entries(old).filter(([k])=>!(k in next))));};

  function chooseType(next:string){setType(next);set(initial.legal(next));setBillingSame(initial.billingSame(next));setTouched(t=>t.filter(x=>!legalKeys.includes(x)));}
  function clearAll(){set({...Object.fromEntries(legalKeys.map(k=>[k,""])),contact_phone:"",contact_email:product.account.email,province:"",ward:"",address_line:"",recipient_name:"",phone:""});setBillingSame(type==="Individual");setRecipientSame(true);setTouched([]);setSubmitted(false);}
  function split(){const n=product.sizes.length,total=product.estimated_quantity!;setSizes(Object.fromEntries(product.sizes.map((s,i)=>[s,String(Math.floor(total/n)+(i<total%n?1:0)||"")])));}
  /** Above the product capacity there is no automatic price: the same details go to Dony as a quote request. */
  async function askDony(form:HTMLFormElement){
    setSubmitted(true);setError("");
    if(Object.keys(errors).some(k=>k!=="sizes")){setError(friendly.INVALID_INPUT);requestAnimationFrame(()=>form.querySelector<HTMLElement>("[aria-invalid=true]:not([id^=size_])")?.focus());return;}
    setBusy(true);
    try{const r=await fetch("/api/orders/quote-requests",{method:"POST",headers:{"content-type":"application/json","Idempotency-Key":crypto.randomUUID()},body:JSON.stringify({...body,...await design.upload()})}),b=await r.json();if(!r.ok)throw Error(b.error?.message);location.assign("/quote-requests");}
    catch(x){setError(x instanceof Error&&x.message&&!(x instanceof TypeError)?x.message:problem());setBusy(false);}
  }
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(over)return askDony(e.currentTarget);
    setSubmitted(true);setError("");
    const form=e.currentTarget;
    if(Object.keys(errors).length){setError(friendly.INVALID_INPUT);requestAnimationFrame(()=>{const first=form.querySelector<HTMLElement>("[aria-invalid=true]");first?.focus({preventScroll:true});first?.scrollIntoView({block:"center"});});return;}
    setBusy(true);
    try{await requestQuote({...body,...await design.upload()},trackingEnabled?currentCheckoutJourney(product.product_id,designId):null);}
    catch(x){setError(x instanceof QuoteError?x.message:x instanceof Error&&!(x instanceof TypeError)?x.message:problem());if(x instanceof QuoteError)setServer(x.fields);setBusy(false);}
  }
  const field=(name:string,label:string,attrs:InputHTMLAttributes<HTMLInputElement>={},hint="")=>{const message=shown(name);return <div className="order-field" key={name}><label htmlFor={name}>{label}</label>
    <input id={name} name={name} value={v[name]} onChange={e=>set({[name]:e.target.value})} onBlur={()=>touch(name)} aria-required="true" aria-invalid={!!message} aria-describedby={[hint&&`hint_${name}`,message&&`err_${name}`].filter(Boolean).join(" ")||undefined} {...attrs}/>
    {hint&&<small id={`hint_${name}`} className="order-hint">{hint}</small>}{message&&<small id={`err_${name}`} className="field-error">{message}</small>}</div>;};
  const address=(names:typeof deliveryNames)=>{const {province,ward,address_line:street}=names;return <><div className="order-address-units">
    <UnitCombobox name={province} label="Province or city *" options={provinces} value={v[province]} onPick={x=>set(x===v[province]?{[province]:x}:{[province]:x,[ward]:""})} onBlur={()=>touch(province)} placeholder="Type to search" error={shown(province)}/>
    <UnitCombobox key={v[province]} name={ward} label="Ward or commune *" options={wardsOf(v[province])} value={v[ward]} onPick={x=>set({[ward]:x})} onBlur={()=>touch(ward)} placeholder={v[province]?"Type to search":"Choose a province first"} disabled={!v[province]} error={shown(ward)}/></div>
    {field(street,"House number and street *",{autoComplete:names===deliveryNames?"address-line1":"off"})}</>;};
  const billing=(title:string,same:string)=><fieldset className="order-address"><legend>{title}</legend>
    <label className="order-check"><input type="checkbox" checked={billingSame} onChange={e=>setBillingSame(e.target.checked)}/> <span>{same}</span></label>{!billingSame&&address(billingNames)}</fieldset>;
  const typeError=shown("buyer_type"),sizeError=shown("sizes"),over=!invalidSizes&&qty>max;

  const tier=product.tiers?.find(t=>qty>=t.from&&(t.to==null||qty<=t.to));
  return <form className="order-create-grid" onSubmit={submit} noValidate><div className="order-create-fields">
    <section className="order-card order-design-card"><h2><i>1</i> Your design</h2><div className="order-design-head"><strong>{product.name}</strong><span>{!product.source_design_request_id&&<a href={`/designs/new?${new URLSearchParams({product_id:product.product_id,design_id:designId,from:"order"})}`} onClick={()=>sessionStorage.setItem(draftKey(designId),JSON.stringify(body))}>Edit design</a>}<a href="/designs">Choose another design</a></span></div>
      {!design.creating&&!design.files.front&&!design.files.back&&product.image_url&&<img className="checkout-cover" src={product.image_url} alt={product.name}/>}
      <DesignFiles {...design.files}/>
      {design.creating&&<p role="status">Creating the front and back images…</p>}{options?<div className="design-choices">{([
        ["Fabric","material",options.materials.map(m=>[m,m])],
        ["Fabric colour","color",shades(chosen.material).map(c=>[c,c])],
        // Same fabric and colour rules as the design tool, so the form never offers a method it would refuse.
        ["Print method","print_method",options.methods.filter(m=>sides.every(s=>!["Front","Back"].includes(s)||m.sides.includes(s))&&(!m.code||!printProblem(m,options.fabrics.find(f=>f.label===chosen.material),options.light_colors.includes(chosen.color),options.overrides))).map(m=>[m.id,m.name])],
      ] as [string,keyof typeof chosen,string[][]][]).map(([label,key,list])=><label key={key}>{label}<select value={chosen[key]} onChange={e=>{const value=e.target.value;setChosen(old=>({...old,[key]:value,...(key==="material"&&!shades(value).includes(old.color)?{color:shades(value)[0]??old.color}:{})}));setServer({});}}>{!list.some(([v])=>v===chosen[key])&&<option value={chosen[key]}>{chosen[key]}</option>}{list.map(([v,name])=><option key={v} value={v}>{name}</option>)}</select></label>)}<label>Print side<output>{sides.length?sides.map(s=><span key={s}>{sideName[s]??s}</span>):"No print"}</output></label></div>:<DesignSpec spec={product.spec}/>}
      {(Object.keys(changes).length>0)&&<p className="order-quote-hint">You changed the print choices. The garment images still show the saved design, so Dony checks your changes before production.</p>}
      {design.error&&<p role="alert" className="order-quote-error">{design.error} <button type="button" className="order-link" onClick={design.retry}>Try again</button></p>}</section>

    <section className="order-card"><fieldset className="order-types"><legend><i>2</i> Who is this order for? *</legend><div>{[["BusinessBuyer","Company or organization","Uniforms for your staff"],["Individual","Individual","For yourself, family or a group"]].map(([value,label,hint])=><label key={value} className={type===value?"is-selected":undefined}><input type="radio" name="buyer_type" value={value} checked={type===value} onChange={()=>chooseType(value)} aria-invalid={!!typeError} aria-describedby={typeError?"err_buyer_type":undefined}/><span><strong>{label}</strong><small>{hint}</small></span></label>)}</div></fieldset>{typeError&&<small id="err_buyer_type" className="field-error">Choose one.</small>}</section>

    <section className="order-card"><div className="order-card-head"><h2><i>3</i> Sizes and quantities *</h2><a className="order-card-link" href={`/products/${product.product_id}#size-guide`} target="_blank" rel="noreferrer">Size guide</a></div>
      {product.estimated_quantity&&!draft?<p className="order-quote-hint">{`Expected quantity from your design request: ${product.estimated_quantity}.`} <button type="button" className="order-link" onClick={split}>Split evenly across sizes</button></p>:null}
      <div className="order-steppers">{product.sizes.map(s=><div key={s} role="group" aria-label={`Size ${s}`} className={Number(sizes[s])>0?"is-filled":undefined}><label htmlFor={`size_${s}`}>{s}</label><span className="order-qty"><button type="button" aria-label={`Remove one ${s}`} disabled={!(Number(sizes[s])>0)} onClick={()=>{setSizes({...sizes,[s]:String(Math.max(0,(Number(sizes[s])||0)-1)||"")});touch("sizes");}}><Icon name="minus" /></button><input id={`size_${s}`} aria-label={`${s} quantity`} inputMode="numeric" placeholder="0" maxLength={5} value={sizes[s]} aria-invalid={!!sizeError} aria-describedby="order-pieces" onChange={e=>setSizes({...sizes,[s]:e.target.value.trim()})} onBlur={()=>{if(qty>0)touch("sizes");}}/><button type="button" aria-label={`Add one ${s}`} onClick={()=>setSizes({...sizes,[s]:String((Number(sizes[s])||0)+1)})}><Icon name="plus" /></button></span></div>)}</div>
      <p id="order-pieces" className={`order-pieces${sizeError||over?" is-off":""}${qty>=min&&!over?" is-ok":""}`} aria-live="polite"><strong>{`${qty||0} pcs`}</strong> <span>{`Minimum ${min} · Maximum ${max}`}</span><span className="order-pieces-meter" aria-hidden style={{"--p":Math.min(1,(qty||0)/Math.max(1,min))} as React.CSSProperties}/>{(sizeError||over)&&<span className="order-pieces-error">{errors.sizes}</span>}</p>
      {over&&<p className="order-quote-hint">Larger orders are quoted directly by Dony. Fill in the steps below, then send the request. The price is valid for 7 days.</p>}
      {qty<sampleFrom?<label className="order-check"><input type="checkbox" checked={sample} onChange={e=>setSample(e.target.checked)}/>
        <span><strong>Make a physical sample first</strong><small className="order-hint">Optional. The fee is twice the 10–49 price plus fabric and print surcharges. You also pay for delivery. The sample fee is part of the contract total and is billed separately only if you cancel.</small></span>
      </label>:<p className="order-quote-hint">A free physical sample is required before production from {sampleFrom} pieces, for every buyer.</p>}
      {type==="Individual"&&qty>99&&<p className="order-quote-hint">Dony Sales will contact you to confirm this large individual order.</p>}</section>

    <section className="order-card" id="contract"><h2><i>4</i> Contract details</h2>
      {prefilled&&<p className="order-quote-hint">Filled in from your earlier details. Check them before you continue. <button type="button" className="order-link" onClick={clearAll}>Clear and enter new details</button></p>}
      {!type?<p className="order-quote-hint">Choose who this order is for in step 2 first.</p>:company?<>
        {field("buyer_legal_name","Company name *",{autoComplete:"organization"},"Enter the exact legal name on your business registration certificate. It is printed in the contract.")}
        {field("buyer_tax_id","Tax ID *",{inputMode:"numeric",autoComplete:"off"},"10 digits, or 13 for a branch (0101234567-001), as on your business registration certificate.")}
        {billing("Registered business address *","Same as the delivery address")}
        <p className="order-signer"><span>Contract signer</span> <strong>{product.account.full_name}</strong> <a href="/profile">Edit in your profile</a></p>
        {field("signer_position","Signer's position *",{autoComplete:"organization-title"})}</>:<>
        {field("buyer_legal_name","Full name *",{autoComplete:"name"},"Enter your name exactly as on your citizen ID card. It is printed in the contract.")}
        {billing("Contract address *","Same as the delivery address")}</>}</section>

    <section className="order-card"><h2><i>5</i> Contact</h2>
      {field("contact_phone","Phone or Zalo *",{type:"tel",autoComplete:"tel"},"Dony calls this number to confirm your sample and order.")}
      {field("contact_email","Email *",{type:"email",autoComplete:"email"})}</section>

    <section className="order-card" id="delivery"><h2><i>6</i> Delivery in Vietnam</h2>
      {address(deliveryNames)}
      <label className="order-check"><input type="checkbox" checked={recipientSame} onChange={e=>setRecipientSame(e.target.checked)}/> <span>I will receive the goods</span></label>
      {!recipientSame&&<>{field("recipient_name","Recipient name *",{autoComplete:"off"})}{field("phone","Recipient phone *",{type:"tel",autoComplete:"off"})}</>}
      <div className="bp-date"><label htmlFor="needed_by"><strong>Needed by *</strong></label>
        <DateField id="needed_by" value={neededBy} min={earliest} invalid={!!shown("needed_by")||tooSoon} onBlur={()=>touch("needed_by")} onChange={v=>{setNeededBy(v);setServer(old=>Object.fromEntries(Object.entries(old).filter(([k])=>k!=="needed_by")));}}/>
        {(shown("needed_by")||tooSoon)&&<p className="bp-warn" role="alert">{errors.needed_by}</p>}</div></section>
  </div>
  <aside className="order-card order-quote">
    <div className="quote-title"><h2>Your quote</h2><strong>{product.name}</strong></div>
    <dl className="order-money" aria-live="polite">
      <div><dt>Total quantity</dt><dd>{qty||0} pcs</dd></div>
      {qty>0&&<div><dt>Quantities</dt><dd>{sizesLabel(body.size_quantities)}</dd></div>}
      {tier&&!over&&<div><dt>Base price per garment</dt><dd>{vnd(tier.unit_price_vnd)}</dd></div>}
      <div><dt>Physical sample</dt><dd>{qty>=sampleFrom?"Required · free":sample?"Requested":"None"}</dd></div>
    </dl>
    <p>{over?"Large orders are priced by Dony. A price is valid for 7 days.":"The final quote includes fabric, printing, delivery and any service fees."}</p>
    <button className="order-primary" disabled={busy||design.creating}>{over?(busy?"Sending…":"Request a quote"):(busy?"Calculating…":"Get quote")}</button>
    {error&&(error!==friendly.INVALID_INPUT||Object.keys(errors).length>0)&&<Problem className="order-quote-error" text={error}/>}
    <small>No order or payment is created until you review and submit the quote.</small>
  </aside></form>;
}
