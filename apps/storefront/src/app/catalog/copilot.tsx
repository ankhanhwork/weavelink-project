"use client";
import {Icon} from "@weavelink/auth/icon";
import {problemText} from "../../lib/problem";
import {contact} from "../home/content";
import {chatActions,type ChatAction} from "../../lib/copilot-actions";
import {useEffect,useRef,useState} from "react";
import {catalogImageSrc} from "../../lib/catalog-presentation";
import {displayName,styleName} from "../../lib/catalog-styles";
import {printMethodLabel} from "../../../../../packages/domain/catalog/print-rules";
type Candidate={product_id:string;name:string;name_en?:string;category:string;branch:string;sku?:string;image_id?:string|null;image_ids?:string[];catalog_image_url?:string;price_from?:number};
type CatalogCategory={code:string;parent_code:string|null;name_vi:string;name_en?:string;count:number};
type Profile=Record<string,unknown>|null;
type Fact={product_id:string;product_version:number;branch:string;facts:{name:string;category:string;sku?:string;min_order_quantity:number;max_units_per_order:number;tiers:{from:number;to:number|null;unit_price_vnd:number}[];materials:{label:string;surcharge_vnd:number;profile:Profile}[];print_methods:{option:string;surcharge_vnd:number;method:Record<string,unknown>|null}[];industries?:string[]}};
type Intent={industries:string[];criteria:string[];season:"hot"|"cold"|null;searched?:number;matched?:number};
type ChatSummary={conversation_id:string;title:string|null;updated_at?:string};
type ChatHistory={conversation_id?:string;exchanges:Exchange[];selection:string[];conversations?:ChatSummary[]};
type Exchange={question:string;answer:string;action?:ChatAction;comparison?:{products:Fact[];fromCurrentCatalog?:boolean}};
type Answer={exchange?:Exchange;route?:"compare"|"policy"|"outside"|"product";answer:string;candidate_product_ids:string[];products:Fact[];intent?:Intent};
const shown=(name:string)=>displayName(styleName(name));
const money=(n:number)=>`${n.toLocaleString("vi-VN")} ₫`;
// MFG-04 5.6.3: scores 1–5 per fabric criterion, shown as dots (S14-03).
const criteria:[string,string][]=[["breathability","Breathability / sweat"],["wash_durability","Machine-wash durability"],["wrinkle_resistance","Wrinkle resistance"],["abrasion_resistance","Abrasion resistance"],["stretch","Stretch"],["shape_retention","Shape retention"]];
const criterionLabel:Record<string,string>=Object.fromEntries(criteria);
const score=(p:Profile,key:string)=>typeof p?.[`score_${key}`]==="number"?Number(p[`score_${key}`]):null;
const Dots=({n}:{n:number})=><span className="copilot-dots" aria-label={`${n} of 5`}>{[1,2,3,4,5].map(i=><i key={i} className={i<=n?"is-on":""}/>)} <b>{n}/5</b></span>;
const fromPrice=(f:Fact["facts"])=>f.tiers.length?Math.min(...f.tiers.map(t=>t.unit_price_vnd))+(f.materials.length?Math.min(...f.materials.map(m=>m.surcharge_vnd)):0):null;

function ReplyText({text,language}:{text:string;language:"en"|"vi"}) {
  const formatted=text.trim().replace(/[ \t]+(?=[•●▪]\s+|\d{1,2}\)\s+|[-*]\s+(?:\*\*|[A-ZÀ-Ỹ]))/gu,"\n");
  if(formatted.length<=400)return <p className="copilot-answer">{formatted}</p>;
  const boundary=formatted.lastIndexOf("\n",350);
  const split=boundary>=160?boundary:formatted.lastIndexOf(" ",350);
  const end=split>0?split:350;
  return <>
    <p className="copilot-answer">{formatted.slice(0,end)}</p>
    <details className="copilot-reply-details">
      <summary>{language==="vi"?"Xem thêm":"Read more"}</summary>
      <p className="copilot-answer">{formatted.slice(end).trimStart()}</p>
    </details>
  </>;
}

function ComparisonTable({comparison,language}:{comparison:NonNullable<Exchange["comparison"]>;language:"en"|"vi"}) {
  const {products,fromCurrentCatalog}=comparison;
  const best=(key:string)=>Math.max(0,...products.map(p=>Math.max(0,...(p.facts.materials??[]).map(m=>score(m.profile,key)??0))));
  return <>
    {fromCurrentCatalog&&<p className="copilot-note">{language==="vi"?"Bảng được khôi phục từ catalog hiện tại. Nhận xét bên dưới là câu trả lời đã lưu.":"Table restored from the current catalog. The verdict below is the saved reply."}</p>}
    <div className="copilot-table" role="region" aria-label="Product comparison facts" tabIndex={0}><table><thead><tr><th/>{products.map(p=><th key={p.product_id} scope="col"><small>{p.facts.sku}</small><a href={`/products/${p.product_id}`}>{shown(p.facts.name)}</a></th>)}</tr></thead><tbody>
          <tr className="copilot-group"><th colSpan={products.length+1}>Price / piece by order quantity</th></tr>
          <tr><th scope="row">Quantity tiers</th>{products.map(p=><td key={p.product_id}>
            {(p.facts.tiers??[]).filter(t=>t.to===null||t.to>=p.facts.min_order_quantity).map(t=><p key={t.from}>
              {Math.max(t.from,p.facts.min_order_quantity)}{t.to===null?"+":`–${t.to}`} pcs · {money(t.unit_price_vnd)}
            </p>)}
          </td>)}</tr>
          <tr className="copilot-group"><th colSpan={products.length+1}>Fabric · material profile</th></tr>
          <tr><th scope="row">Material</th>{products.map(p=><td key={p.product_id}>{(p.facts.materials??[]).map(m=><p key={m.label}>{m.label}{m.surcharge_vnd?` · +${money(m.surcharge_vnd)}`:""}</p>)}</td>)}</tr>
          {criteria.map(([key,label])=>{const top=best(key);return <tr key={key}><th scope="row">{label}</th>{products.map(p=>{const scores=(p.facts.materials??[]).map(m=>({m,n:score(m.profile,key)}));const max=Math.max(0,...scores.map(s=>s.n??0));
            return <td key={p.product_id} className={max&&max===top&&products.length>1?"is-best":""}>{scores.some(s=>s.n!==null)?scores.map(s=><p key={s.m.label}>{p.facts.materials.length>1&&<small>{s.m.label} </small>}{s.n!==null?<Dots n={s.n}/>:"—"}</p>):<span className="copilot-missing">No data yet</span>}</td>;})}</tr>;})}
          <tr className="copilot-group"><th colSpan={products.length+1}>Print &amp; production</th></tr>
          <tr><th scope="row">Print methods</th>{products.map(p=><td key={p.product_id}>{[...new Set((p.facts.print_methods??[]).filter(o=>o.method).map(o=>printMethodLabel({code:(o.method!.code as string)??null,name:String(o.method!.name)})))].join(" · ")||"—"}</td>)}</tr>
          <tr><th scope="row">MOQ / max per order</th>{products.map(p=><td key={p.product_id}>{p.facts.min_order_quantity} / {p.facts.max_units_per_order} pcs</td>)}</tr>
        </tbody></table></div>
  </>;
}

function ComparisonProduct({product,language}:{product:Candidate;language:"en"|"vi"}) {
  const source=catalogImageSrc(product)??(product.image_ids?.[0]?`/api/catalog/images/${product.image_ids[0]}`:undefined);
  const [failedImage,setFailedImage]=useState<string>();
  return <>
    <span className="copilot-product-photo">
      {source&&failedImage!==source
        ? <img src={source} alt="" loading="lazy" onError={()=>setFailedImage(source)}/>
        : <span>{language==="vi"?"Chưa có ảnh":"No image"}</span>}
    </span>
    <span className="copilot-product-label">
      {product.sku&&<span className="copilot-product-sku">{product.sku}</span>}
      <strong>{shown(product.name)}</strong>
      <span className="copilot-product-price">{typeof product.price_from==="number"
        ? <>{language==="vi"?"Từ":"From"} <b>{money(product.price_from)}</b> {language==="vi"?"/ sản phẩm":"/ garment"}</>
        : language==="vi"?"Chưa có giá":"Price unavailable"}</span>
    </span>
  </>;
}

export function CopilotCompareButton({productId,lang="en"}:{productId?:string;lang?:"vi"|"en"}) {
  return <button type="button" className="copilot-entry" onClick={()=>window.dispatchEvent(new CustomEvent("dony-compare",{detail:productId}))}><span aria-hidden="true">✦</span>{productId?(lang==="vi"?"So sánh sản phẩm":"Compare products"):(lang==="vi"?"Mua sắm cùng Dony AI":"Shop with Dony AI")}</button>;
}

export function Copilot({language,hotline}:{language:"en"|"vi";hotline:{number:string;display:string}|null}) {
  const [selected,setSelected]=useState<string[]>([]),[catalog,setCatalog]=useState<Candidate[]>([]),[mode,setMode]=useState<"compare"|"advisory">("advisory"),[question,setQuestion]=useState(""),[answer,setAnswer]=useState<Answer>(),[error,setError]=useState(""),[busy,setBusy]=useState(false),[member,setMember]=useState(false),[loading,setLoading]=useState(false),[historyError,setHistoryError]=useState(false),[opened,setOpened]=useState(false),[asked,setAsked]=useState(""),[wide,setWide]=useState(false),[past,setPast]=useState<Exchange[]>([]),[contextId,setContextId]=useState<string>();
  const [search,setSearch]=useState(""),[pickerError,setPickerError]=useState(false),[topic,setTopic]=useState<"chat"|"advisory"|"policy">("chat");
  const [chatId,setChatId]=useState<string>();
  const [chats,setChats]=useState<ChatSummary[]>([]);
  const [showHistory,setShowHistory]=useState(false);
  const [chatError,setChatError]=useState("");
  const [failedQuestion,setFailedQuestion]=useState("");
  const [suggestions,setSuggestions]=useState<string[]>([]);
  const [entryProduct,setEntryProduct]=useState<string>();
  const [advisoryProduct,setAdvisoryProduct]=useState<Candidate>();
  const transcriptBottom=useRef<HTMLDivElement>(null);
  const limit=4;
  const dialog=useRef<HTMLDialogElement>(null),abort=useRef<AbortController|null>(null), composer=useRef<HTMLInputElement>(null);
  const [returnTo,setReturnTo]=useState("/catalog");
  useEffect(()=>{
    const controller=new AbortController();
    const hash=new URLSearchParams(window.location.hash.slice(1));
    const ids=(hash.get("compare")??"").split(",").filter(id=>/^[a-f0-9-]{36}$/i.test(id));
    if(ids.length&&ids.length<=3){
      setSelected([...new Set(ids)]);setEntryProduct(ids[0]);
      Promise.all(ids.map(id=>fetch(`/api/catalog/${id}`,{signal:controller.signal}).then(r=>r.ok?r.json():null)))
        .then(items=>{setCatalog(old=>[...old,...items.filter(Boolean)]);setSelected(items.filter(Boolean).map(p=>p.product_id));}).catch(()=>{});
    }
    if(ids.length||hash.get("advisory")==="1"){setOpened(true);setContextId(window.location.pathname.match(/^\/products\/([0-9a-f-]{36})/i)?.[1]);}
    setReturnTo(window.location.pathname+window.location.search+window.location.hash);
    return()=>{controller.abort();abort.current?.abort();};
  },[]);
  useEffect(()=>{
    function compare(event:Event){
      showChat((event as CustomEvent<string|undefined>).detail);
    }
    window.addEventListener("dony-compare",compare);
    return()=>window.removeEventListener("dony-compare",compare);
  },[]);
  useEffect(()=>{if(opened&&!dialog.current?.open)dialog.current?.showModal();if(!opened&&dialog.current?.open)dialog.current?.close();},[opened]);
  async function restoreChat(history:ChatHistory,signal:AbortSignal){
    setAdvisoryProduct(undefined);
    setChatId(history.conversation_id);setPast(history.exchanges);
    if(history.conversations)setChats(history.conversations);
    const action=history.exchanges.findLast(turn=>turn.action)?.action;
    setMode(action==="start_compare"?"compare":"advisory");
    setTopic(action==="start_policy"?"policy":action==="start_product"?"advisory":"chat");
    setSelected([]);
    if(action!=="start_compare"||!history.selection.length)return;
    const items=await Promise.all(history.selection.map(id=>fetch(`/api/catalog/${id}`,{signal}).then(r=>r.ok?r.json():null)));
    if(signal.aborted)return;
    setCatalog(old=>[...old,...items.filter(Boolean)]);
    setSelected(items.filter(Boolean).map(p=>p.product_id));
  }
  useEffect(()=>{
    if(!opened)return;
    const controller=new AbortController();
    setLoading(true);setHistoryError(false);setMember(false);setPast([]);setChats([]);setChatError("");setShowHistory(false);
    fetch("/api/catalog/copilot",{signal:controller.signal,cache:"no-store"}).then(async response=>{
      if(response.status===401)return;
      if(!response.ok)throw new Error();
      const history=await response.json();
      if(controller.signal.aborted)return;
      await restoreChat(history,controller.signal);
      // BUG-48: the products in the link (Compare products, then sign in) win over the saved chat.
      const linked=[...new Set((new URLSearchParams(window.location.hash.slice(1)).get("compare")??"").split(",").filter(id=>/^[a-f0-9-]{36}$/i.test(id)))].slice(0,3);
      if(linked.length&&!controller.signal.aborted){
        const items=(await Promise.all(linked.map(id=>fetch(`/api/catalog/${id}`,{signal:controller.signal}).then(r=>r.ok?r.json():null)))).filter(Boolean);
        if(items.length&&!controller.signal.aborted){setCatalog(old=>[...old,...items]);setSelected(items.map(p=>p.product_id));setMode("compare");setTopic("chat");}
      }
      if(!controller.signal.aborted)setMember(true);
    }).catch(()=>{if(!controller.signal.aborted)setHistoryError(true);})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return()=>controller.abort();
  },[opened]);
  async function switchChat(id?:string){
    if(busy||!member)return;
    const controller=new AbortController();
    abort.current=controller;setBusy(true);setChatError("");
    try {
      const response=id
        ? await fetch(`/api/catalog/copilot?conversation_id=${encodeURIComponent(id)}`,{signal:controller.signal,cache:"no-store"})
        : await fetch("/api/catalog/copilot",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode:"new_conversation",language}),signal:controller.signal});
      if(response.status===401){setMember(false);setPast([]);setChats([]);}
      if(!response.ok)throw new Error();
      const history=await response.json() as ChatHistory;
      if(controller.signal.aborted)return;
      setQuestion("");setAnswer(undefined);setAsked("");setError("");setSearch("");setEntryProduct(undefined);
      const url=new URL(window.location.href);url.hash="advisory=1";window.history.replaceState(null,"",url);setReturnTo(url.pathname+url.search+url.hash);
      await restoreChat(history,controller.signal);
      setShowHistory(false);
    } catch {
      if(!controller.signal.aborted)setChatError(language==="vi"?"Chưa mở được cuộc trò chuyện. Vui lòng thử lại.":"Could not open the chat. Please try again.");
    } finally {
      if(abort.current===controller)setBusy(false);
    }
  }
  function recordChat(id:string|undefined,exchange:Exchange){
    if(id){
      setChatId(id);
      setChats(old=>[{conversation_id:id,title:old.find(chat=>chat.conversation_id===id)?.title??(exchange.action?null:exchange.question),updated_at:new Date().toISOString()},...old.filter(chat=>chat.conversation_id!==id)]);
    }
    setPast(old=>[...old,exchange]);
  }
  useEffect(()=>{if(opened&&!loading)transcriptBottom.current?.scrollIntoView({block:"end"});},[opened,loading,past,asked,answer,mode]);
  useEffect(()=>{
    setSuggestions([]);
    if(!opened||!member||!answer?.exchange||answer.route) return;
    const controller=new AbortController();
    fetch("/api/catalog/copilot",{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({mode:"suggest",language,conversation_id:chatId}),
      signal:controller.signal,
    }).then(response=>response.ok?response.json():null)
      .then(data=>{if(!controller.signal.aborted&&Array.isArray(data?.suggestions))setSuggestions(data.suggestions);})
      .catch(()=>{});
    return()=>controller.abort();
  },[opened,member,answer,language,chatId]);
  const group=catalog.find(p=>p.product_id===selected[0])?.category;
  useEffect(()=>{
    if(!opened||!member||mode!=="compare")return;
    const controller=new AbortController();
    const timer=setTimeout(async()=>{
      setPickerError(false);
      try {
        const params=new URLSearchParams({page_size:"30",q:search,...(group?{category:group}:{})});
        const response=await fetch(`/api/catalog?${params}`,{signal:controller.signal,cache:"no-store"});
        if(!response.ok)throw new Error();
        const result=await response.json();
        setCatalog(old=>[...new Map([...old.filter(p=>selected.includes(p.product_id)),...result.products as Candidate[]].map(p=>[p.product_id,p])).values()]);
      } catch {if(!controller.signal.aborted)setPickerError(true);}
    },200);
    return()=>{clearTimeout(timer);controller.abort();};
  },[opened,member,mode,search,group,selected]);
  function choose(ids:string[]){
    setSelected(ids);setAnswer(undefined);setError("");abort.current?.abort();setBusy(false);
    const url=new URL(window.location.href);
    url.hash=ids.length?new URLSearchParams({compare:ids.join(",")}).toString():"advisory=1";
    window.history.replaceState(null,"",url);setReturnTo(url.pathname+url.search+url.hash);
  }
  async function send(followup=false,text?:string){
    const q=followup?(text??question).trim():"";
    if(busy||!member||(followup&&!q))return;
    if(followup&&text===undefined)setQuestion("");
    setFailedQuestion("");
    abort.current?.abort();const c=new AbortController();abort.current=c;setBusy(true);setError("");setAnswer(undefined);
    setAsked(q|| (language==="vi"?"So sánh sản phẩm đã chọn":"Compare selected products"));
    const productContext=advisoryProduct?.product_id??contextId;
    try{const r=await fetch("/api/catalog/copilot",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode:q?(mode==="compare"&&selected.length>=2?"compare":topic):"compare",...(mode==="compare"&&selected.length>=2&&topic!=="policy"?{product_ids:selected}:{candidate_limit:limit,...(productContext&&topic!=="policy"?{context_product_id:productContext}:{})}),question:q,language,conversation_id:chatId}),signal:c.signal});const b=await r.json();if(r.status===401){setMember(false);setPast([]);}
      // Customers see a plain message; codes and request ids stay out of the UI.
      if(!r.ok)throw new Error(b.error?.message??"AI Copilot is unavailable right now.");setAnswer(b);if(b.route==="compare")setMode("compare");if(b.exchange)recordChat(b.conversation_id,b.exchange);setAsked("");}
    catch(e){if((e as Error).name!=="AbortError"){setError(problemText(e,"AI Copilot is unavailable right now."));setFailedQuestion(q);}}finally{if(abort.current===c)setBusy(false);}
  }
  function showChat(productId?:string){
    const url=new URL(window.location.href);
    url.hash=productId?new URLSearchParams({compare:productId}).toString():"advisory=1";
    window.history.replaceState(null,"",url);setReturnTo(url.pathname+url.search+url.hash);
    setContextId(url.pathname.match(/^\/products\/([0-9a-f-]{36})/i)?.[1]);
    setEntryProduct(productId);setOpened(true);
  }
  async function start(action:ChatAction,ids:string[]=entryProduct?[entryProduct]:[]){
    if(busy||!member)return;
    const controller=new AbortController();
    abort.current=controller;setBusy(true);setError("");setAnswer(undefined);
    setAsked(chatActions[action][language][0]);
    try {
      const response=await fetch("/api/catalog/copilot",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode:action,language,conversation_id:chatId}),signal:controller.signal});
      const exchange=await response.json();
      if(response.status===401){setMember(false);setPast([]);}
      if(!response.ok)throw new Error(exchange.error?.message??"Chat is temporarily unavailable.");
      recordChat(exchange.conversation_id,{question:exchange.question,answer:exchange.answer,action});setAsked("");setSearch("");
      setMode(action==="start_compare"?"compare":"advisory");
      setTopic(action==="start_policy"?"policy":action==="start_product"?"advisory":"chat");
      setAdvisoryProduct(undefined);
      if(action==="start_compare"){
        setSelected(ids);
        const items=await Promise.all(ids.map(id=>fetch(`/api/catalog/${id}`,{signal:controller.signal}).then(r=>r.ok?r.json():null)));
        setCatalog(old=>[...old,...items.filter(Boolean)]);
        setSelected(items.filter(Boolean).map(p=>p.product_id));
      }else composer.current?.focus();
    }catch(e){if(!controller.signal.aborted)setError(problemText(e,"Chat is temporarily unavailable."));}
    finally{if(abort.current===controller)setBusy(false);}
  }
  const close=()=>{setOpened(false);abort.current?.abort();setBusy(false);setAsked("");setAnswer(undefined);setMode("advisory");setTopic("chat");};
  const ask=(text:string)=>{if(!member){window.location.assign(`/login?return_to=${encodeURIComponent(returnTo)}`);return;}void send(true,text);};
  // Advisory candidates: "Compare these" accepts one compare group only (MFG-04 5.6.5).
  const candidates=answer?.candidate_product_ids.map(id=>answer.products.find(p=>p.product_id===id)).filter((p):p is Fact=>!!p)??[];
  const groups=[...new Set(candidates.map(c=>c.facts.category))];
  const compareThese=()=>void start("start_compare",candidates.slice(0,3).map(c=>c.product_id));
  const image=(id:string)=>{const c=catalog.find(p=>p.product_id===id);return c?.catalog_image_url??(c?.image_id?`/api/catalog/images/${c.image_id}`:null);};

  return <><Launcher hotline={hotline} onOpen={()=>showChat()}/>{dialogEl()}</>;
  function dialogEl(){return <dialog ref={dialog} aria-label="AI Copilot" className={`copilot-dialog${wide?" is-wide":""}`} onCancel={close} onClose={()=>setOpened(false)}>
      <header className="copilot-head"><span className="copilot-spark" aria-hidden="true">✦</span><div><h2>Dony AI Copilot</h2><p>{mode==="compare"&&group?group:"Shopping assistant"}</p></div>
        <button type="button" className="copilot-icon" aria-pressed={wide} aria-label={wide?(language==="vi"?"Thu hẹp khung chat":"Shrink chat"):(language==="vi"?"Mở rộng khung chat":"Expand chat")} title={wide?(language==="vi"?"Thu hẹp":"Shrink"):(language==="vi"?"Mở rộng":"Expand")} onClick={()=>setWide(v=>!v)}><Icon name={wide?"shrink":"expand"} /></button>
        <button type="button" className="copilot-icon" aria-label="Close" onClick={close}><Icon name="close" /></button></header>
      {member&&<div className="copilot-chat-nav">
        <div className="copilot-chat-nav-actions">
          <button type="button" className="copilot-history-toggle" aria-expanded={showHistory} aria-controls="dony-chat-history" onClick={()=>setShowHistory(value=>!value)}>{showHistory?(language==="vi"?"← Về cuộc trò chuyện":"← Back to chat"):(language==="vi"?"Lịch sử":"Chat history")}</button>
          <button type="button" className="copilot-new-chat" disabled={busy} onClick={()=>void switchChat()}><span aria-hidden="true">+</span>{language==="vi"?"Chat mới":"New chat"}</button>
        </div>
        {chatError&&<p role="alert">{chatError}</p>}
      </div>}
      <section id="dony-chat-history" className="copilot-history-view" hidden={!member||!showHistory} aria-labelledby="dony-chat-history-heading">
        <h3 id="dony-chat-history-heading">{language==="vi"?"Cuộc trò chuyện đã lưu":"Saved conversations"}</h3>
        {chats.length?<ul>{chats.map(chat=><li key={chat.conversation_id}>
          <button type="button" disabled={busy} aria-current={chat.conversation_id===chatId?"true":undefined} onClick={()=>void switchChat(chat.conversation_id)}>
            <span className="copilot-history-text"><strong>{chat.title||(language==="vi"?"Cuộc trò chuyện đã lưu":"Saved conversation")}</strong>
              {chat.updated_at&&<time dateTime={chat.updated_at}>{new Intl.DateTimeFormat(language==="vi"?"vi-VN":"en",{dateStyle:"medium",timeStyle:"short"}).format(new Date(chat.updated_at))}</time>}</span>
            <span aria-hidden="true">›</span>
          </button>
        </li>)}</ul>:<p>{language==="vi"?"Chưa có cuộc trò chuyện đã lưu.":"No saved conversations yet."}</p>}
      </section>
      <div className="copilot-body" hidden={member&&showHistory}>
        {loading&&<p role="status">{language==="vi"?"Đang tải cuộc trò chuyện…":"Loading your chat…"}</p>}
        {historyError&&<p role="alert">{language==="vi"?"Chưa tải được lịch sử trò chuyện. Hãy đóng và mở lại.":"Chat history could not be loaded. Close and reopen the chat to retry."}</p>}
        {member&&<>
        <div className="copilot-bubble is-ai">{language==="vi"?"Chào bạn, bạn cần hỗ trợ gì?":"Hello, how can I help you?"}</div>
        <div className="copilot-actions copilot-starters">
          {(Object.keys(chatActions) as ChatAction[]).map(action=><button key={action} type="button" disabled={busy} onClick={()=>void start(action)}>{chatActions[action][language][0]}</button>)}
        </div>
        {(answer?.exchange?past.slice(0,-1):past).map((x,i)=><div key={i} className="copilot-past"><div className="copilot-bubble is-user">{x.question}</div>{x.comparison&&<ComparisonTable comparison={x.comparison} language={language}/>}
          {x.comparison?<div className="copilot-verdict"><p className="copilot-verdict-title">✦ AI verdict</p><ReplyText text={x.answer} language={language}/></div>:<div className="copilot-bubble is-ai"><ReplyText text={x.answer} language={language}/></div>}</div>)}
        {mode==="advisory"&&topic==="advisory"&&!contextId&&<AdvisoryPicker key={chatId} language={language} product={advisoryProduct} onProduct={setAdvisoryProduct} onPrompt={text=>{setQuestion(text);composer.current?.focus();}} disabled={busy}/>}
        {mode==="compare"&&<fieldset className="detail-compare-options">
          <legend>{group?`Comparing in ${group}`:"Choose a product to set the category"} · {selected.length}/3</legend>
          <input type="search" aria-label="Find products to compare" placeholder="Find products to compare" value={search} maxLength={100} onChange={e=>setSearch(e.target.value)}/>
          {selected.length>0&&<ul className="copilot-selected-products" aria-label={language==="vi"?"Sản phẩm đã chọn":"Selected products"}>
            {selected.map(id=>{
              const product=catalog.find(p=>p.product_id===id);
              return <li key={id}>
                {product?<ComparisonProduct product={product} language={language}/>:<span role="status">{language==="vi"?"Đang tải sản phẩm đã chọn…":"Loading selected product…"}</span>}
                <button type="button" className="copilot-remove-product" aria-label={`${language==="vi"?"Bỏ chọn":"Remove"} ${product?.sku??product?.name??id}`} onClick={()=>choose(selected.filter(x=>x!==id))}><Icon name="close" /></button>
              </li>;
            })}
          </ul>}
          {pickerError&&<p role="alert">Products are temporarily unavailable.</p>}
          <div className="copilot-picker">{catalog.filter(p=>!selected.includes(p.product_id)&&(!group||p.category===group)).map(p=><button type="button" key={p.product_id} disabled={busy||selected.length>=3||Boolean(selected.length&&!group)} onClick={()=>choose([...selected,p.product_id])}>
            <ComparisonProduct product={p} language={language}/><span className="copilot-product-add" aria-hidden="true">+</span>
          </button>)}</div>
          <button type="button" className="copilot-primary" disabled={busy||selected.length<2||!group} onClick={()=>void send()}>Compare selected products</button>
          {selected.length>0&&<button type="button" onClick={()=>choose([])}>Clear selection</button>}
        </fieldset>}
        {(asked||answer?.exchange?.question)&&<div className="copilot-bubble is-user">{asked||answer?.exchange?.question}</div>}
        {error&&<div className="copilot-error"><p role="alert">{error}</p>{failedQuestion&&question===""&&<button type="button" onClick={()=>{setQuestion(failedQuestion);setFailedQuestion("");setAsked("");setError("");composer.current?.focus();}}>{language==="vi"?"Sửa và gửi lại":"Edit and retry"}</button>}</div>}{busy&&<p role="status" className="copilot-typing">AI Copilot is preparing a grounded answer…</p>}
        {answer?.exchange?.comparison&&<ComparisonTable comparison={answer.exchange.comparison} language={language}/>}
        {answer&&<div className={answer.exchange?.comparison?"copilot-verdict":"copilot-bubble is-ai"}>{answer.exchange?.comparison&&<p className="copilot-verdict-title">✦ AI verdict</p>}<div aria-live="polite"><ReplyText text={answer.answer} language={language}/></div>
          {mode==="advisory"&&candidates.length>0&&<><ul className="copilot-cards">{candidates.map(c=>{const img=image(c.product_id),from=fromPrice(c.facts);return <li key={c.product_id}>{img?<img src={img} alt=""/>:<span className="copilot-card-empty" aria-hidden="true"/>}<div><a href={`/products/${c.product_id}`}><strong>{shown(c.facts.name)}</strong></a><small>{c.facts.materials.map(m=>m.label).join(" · ")}{answer.intent?.criteria.length?` · ${answer.intent.criteria.map(k=>{const n=Math.max(0,...c.facts.materials.map(m=>score(m.profile,k)??0));return n?`${(criterionLabel[k]??k).split(" ")[0].toLowerCase()} ${n}/5`:null;}).filter(Boolean).join(", ")}`:""}</small></div>{from!==null&&<b>from {money(from)}</b>}</li>;})}</ul>
            <div className="copilot-actions">{candidates.length>1&&groups.length===1&&<button type="button" className="copilot-primary" onClick={compareThese}>Compare these {Math.min(3,candidates.length)}</button>}<a className="copilot-secondary" href={`/products/${candidates[0].product_id}`}>View {shown(candidates[0].facts.name)}</a></div>
            {groups.length>1&&<p className="copilot-note">These suggestions span {groups.join(", ")}. Comparison works within one group at a time.</p>}</>}
          {mode==="compare"&&answer.candidate_product_ids.length>0&&<ul className="copilot-candidates">{answer.candidate_product_ids.map(id=><li key={id}><a href={`/products/${id}`}>{shown(answer.products.find(p=>p.product_id===id)?.facts.name??"View product")}</a></li>)}</ul>}
</div>}
        {answer&&suggestions.length>0&&<div className="copilot-followups"><p>{language==="vi"?"Bạn có thể hỏi tiếp":"Ask a follow-up"}</p>{suggestions.map(question=><button type="button" key={question} onClick={()=>ask(question)}>{question}</button>)}</div>}
        <div ref={transcriptBottom} aria-hidden="true"/>
        </>}
      </div>
      <footer className="copilot-foot" hidden={member&&showHistory}>{member?<form onSubmit={e=>{e.preventDefault();void send(true);}}><div className="copilot-input"><input ref={composer} aria-label={mode==="compare"?"Follow-up question":"Describe what you need"} placeholder={topic==="policy"?"Ask about shopping policies…":mode==="compare"?"Ask a follow-up about these products…":"Ask about fabric, fit or printing…"} value={question} required onChange={e=>setQuestion(e.target.value)}/><button disabled={busy||!question.trim()} type="submit" aria-label="Send question"><Icon name="send" /></button></div><p>Shopping answers use Dony’s catalog and verified policy sources.</p></form>
        :!loading&&!historyError&&<div className="copilot-guest"><p><strong>{language==="vi"?"Đăng nhập để dùng Dony AI.":"Sign in to use Dony AI."}</strong></p><a href={`/login?return_to=${encodeURIComponent(returnTo)}`}>{language==="vi"?"Đăng nhập":"Sign in"}</a></div>}</footer>
    </dialog>;}
}

function AdvisoryPicker({language,product,onProduct,onPrompt,disabled}:{language:"vi"|"en";product?:Candidate;onProduct:(product?:Candidate)=>void;onPrompt:(text:string)=>void;disabled:boolean}) {
  const [category,setCategory]=useState("");
  const [data,setData]=useState<{category:string;tree:CatalogCategory[];products:Candidate[]}>();
  const [failed,setFailed]=useState<string>();
  const [attempt,setAttempt]=useState(0);
  const vi=language==="vi";
  useEffect(()=>{
    const controller=new AbortController();
    const params=new URLSearchParams({page_size:"4",...(category?{cat:category}:{})});
    fetch(`/api/catalog?${params}`,{signal:controller.signal})
      .then(response=>{if(!response.ok)throw new Error();return response.json();})
      .then(result=>{if(!controller.signal.aborted)setData({category,tree:result.tree,products:result.products});})
      .catch(()=>{if(!controller.signal.aborted)setFailed(category);});
    return()=>controller.abort();
  },[category,attempt]);
  const label=(p:Candidate)=>vi?p.name:p.name_en??shown(p.name);
  const name=product&&label(product);
  const prompts=vi?[`${name} có những chất liệu nào?`,`${name} có những kích cỡ nào?`,`${name} hỗ trợ những phương pháp in nào?`]:[`What fabrics are available for ${name}?`,`What sizes are available for ${name}?`,`Which printing methods work for ${name}?`];
  return <div className="copilot-followups">
    {product?<><p>{vi?"Đang hỏi về":"Asking about"} {name}</p>
      {prompts.map(prompt=><button key={prompt} type="button" disabled={disabled} onClick={()=>onPrompt(prompt)}>{prompt}</button>)}
      <button type="button" disabled={disabled} onClick={()=>onProduct(undefined)}>{vi?"Đổi sản phẩm":"Change product"}</button>
    </>:<>
      {category&&<button type="button" disabled={disabled} onClick={()=>{setCategory("");setFailed(undefined);}}>{vi?"Tất cả danh mục":"All categories"}</button>}
      {failed===category?<><p role="status">{vi?"Chưa tải được catalog.":"Could not load the catalog."}</p><button type="button" onClick={()=>{setFailed(undefined);setAttempt(value=>value+1);}}>{vi?"Thử lại":"Retry"}</button></>
        :data?.category!==category?<p role="status">{vi?"Đang tải catalog…":"Loading catalog…"}</p>
        :category?<><p>{vi?"Chọn sản phẩm":"Choose a product"}</p>{data.products.length?data.products.map(item=><button key={item.product_id} type="button" disabled={disabled} onClick={()=>onProduct(item)}>{label(item)}</button>):<p>{vi?"Danh mục chưa có sản phẩm.":"No products in this category."}</p>}</>
        :<><p>{vi?"Chọn danh mục":"Choose a category"}</p>{data.tree.filter(item=>!item.parent_code&&item.count>0).map(item=><button key={item.code} type="button" disabled={disabled} onClick={()=>{setCategory(item.code);setFailed(undefined);}}>{vi?item.name_vi:item.name_en??item.name_vi}</button>)}</>}
    </>}
  </div>;
}

// Floating launcher (S14-04): Copilot, hotline and Zalo; drag to move, position kept for this browser.
function Launcher({hotline,onOpen}:{hotline:{number:string;display:string}|null;onOpen:()=>void}){
  const [pos,setPos]=useState<{right:number;bottom:number}>({right:20,bottom:24});const drag=useRef<{x:number;y:number;r:number;b:number;moved:boolean}|null>(null);
  useEffect(()=>{try{const v=JSON.parse(localStorage.getItem("copilot-launcher")??"null");if(v&&typeof v.right==="number")setPos(v);}catch{}},[]);
  const down=(e:React.PointerEvent)=>{drag.current={x:e.clientX,y:e.clientY,r:pos.right,b:pos.bottom,moved:false};(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);};
  const move=(e:React.PointerEvent)=>{const d=drag.current;if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.abs(dx)+Math.abs(dy)>4)d.moved=true;
    setPos({right:Math.min(window.innerWidth-70,Math.max(8,d.r-dx)),bottom:Math.min(window.innerHeight-200,Math.max(8,d.b-dy))});};
  const up=()=>{const d=drag.current;drag.current=null;if(d?.moved){try{localStorage.setItem("copilot-launcher",JSON.stringify(pos));}catch{}}return d?.moved;};
  return <div className="copilot-launcher" style={{right:pos.right,bottom:pos.bottom}}>
    <button type="button" className="copilot-launcher-ai" aria-label="Open AI Copilot" title="Open AI Copilot · Drag to move" onPointerDown={down} onPointerMove={move} onPointerUp={e=>{if(!up())onOpen();e.preventDefault();}} onClick={e=>{if(e.detail===0)onOpen();}}>
      <svg aria-hidden="true" viewBox="0 0 24 24" width=".8em" height=".8em" fill="currentColor">
        <path d="M12 0Q14 10 24 12Q14 14 12 24Q10 14 0 12Q10 10 12 0Z"/>
      </svg>
    </button>
    {hotline&&<a className="copilot-launcher-call" href={`tel:${hotline.number}`} aria-label={`Hotline ${hotline.display}`} title={`Hotline ${hotline.display}`}><span aria-hidden="true">✆</span></a>}
    <a className="copilot-launcher-zalo" href={contact.zalo} target="_blank" rel="noopener noreferrer" aria-label="Chat on Zalo" title="Chat on Zalo">Zalo</a>
  </div>;
}
