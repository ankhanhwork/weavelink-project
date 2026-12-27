import {chatActions,type ChatAction} from "./copilot-actions.ts";
import "server-only";
import {withAuthConnection,withCatalogConnection} from "@weavelink/auth/catalog-db";
import {readSessionToken,tokenHash,sameOrigin} from "@weavelink/auth/security";
import {failure,headers,originFor,readBody} from "@weavelink/auth/server";
import {log} from "@weavelink/auth/telemetry";
import {compareSelection,fallback,fallbackFor,isGarmentQuestion,plainAnswer,validateAnswer,technicalAnswer} from "./copilot-contract.ts";
import type {FactProduct} from "./copilot-contract.ts";
import {extractIntent,normalize,rankByIntent} from "./product-search.ts";
import type {SearchProduct} from "./product-search.ts";
import {reserveAiCall,releaseAiCall} from "./copilot-budget.ts";
import {companyContacts} from "./company-contacts.ts";
import {cleanName} from "./catalog-presentation.ts";
import {displayName} from "./catalog-styles.ts";
import {enLabels} from "../../../../packages/auth/src/en-labels.ts";
// Catalogue names are stored in Vietnamese; English answers use the same English name the page shows.
const englishName=(name:string)=>{const shown=displayName(name);return enLabels[shown]??enLabels[name]??shown;};
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const firstConversation="00000000-0000-4000-8000-000000000000";
type Exchange={question:string;answer:string;outOfScope?:boolean;action?:ChatAction;comparison?:{products:FactProduct[];fromCurrentCatalog?:boolean}};
const noPolicySource=(language:unknown)=>language==="vi"?"Chưa có thông tin chính sách đã xác minh cho câu hỏi này. Vui lòng liên hệ Dony.":"Verified policy information is unavailable for this question. Please contact Dony.";
const printOrderingQuestion=/\b(?:dat in|dat theu|dat hang in)\b.{0,60}\b(?:nhu the nao|the nao|ra sao|lam sao|quy trinh|thu tuc|can gi|o dau)\b|\b(?:lam sao|cach|quy trinh|thu tuc) (?:de )?(?:dat in|dat theu|dat hang in)\b|\bhow (?:do i |can i |to )order (?:custom )?(?:printing|embroidery|printed|embroidered)\b/;
// The workflow answered, but not with something usable. A lost connection or a missing configuration is a plain Error instead.
class UnusableAnswer extends Error {name="UnusableAnswer";}
async function workflow(payload:Record<string,unknown>) {
  const endpoint=process.env.MFG04_AI_URL,secret=process.env.MFG04_AI_SECRET;
  if(!endpoint||!secret||new URL(endpoint).protocol!=="https:")throw new Error("Workflow unavailable");
  const reservation=await reserveAiCall(endpoint,undefined,undefined,undefined,payload.mode==="suggest"?0:8);
  if(!reservation)return null;
  const started=Date.now();let status:number|undefined;
  try {
    const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json","X-WeaveLink-Secret":secret},body:JSON.stringify({contract_version:1,...payload}),signal:AbortSignal.timeout(15000),redirect:"error",cache:"no-store"});
    status=response.status;
    if(!response.ok){
      const code=(await readBody(response,65536).catch(()=>null) as {error?:{code?:string}}|null)?.error?.code;
      if(code==="INVALID_ANSWER"||code==="INTENT_UNAVAILABLE")throw new UnusableAnswer(code);
      throw new Error("Workflow unavailable");
    }
    return await readBody(response,65536);
  } catch(error) {
    // MFG-04 §5.5: never log the question, the answer or a raw provider error.
    log("error","ai workflow failed",{mode:payload.mode,status,error:(error as Error).name,duration_ms:Date.now()-started});
    throw error;
  } finally {await releaseAiCall(reservation);}
}

async function policyReply(question:string,language:unknown) {
  if(process.env.MFG04_POLICY_RAG_ENABLED==="true"){
    try {
      const response=await workflow({mode:"policy",question,products:[],history:[],answer_language:language});
      if(response?.intent==="policy"&&typeof response.answer==="string"&&response.answer.trim()&&response.answer.length<=2000&&
         Array.isArray(response.sources)&&response.sources.length>0&&response.sources.length<=4&&
         response.sources.every(id=>Number.isInteger(id)&&id>=1&&id<=4)){
        const source=language==="vi"?"Nguồn":"Source";
        return `${response.answer.trim()}\n\n${source}: Dony Shopping Guide (WeaveLink demo).`;
      }
      const status=response?.policy_status;
      const reason=status==="provider_failure"||status==="invalid_citations"||status==="insufficient_evidence"
        ?status:Array.isArray(response?.sources)&&response.sources.length===0?"insufficient_evidence":"invalid_response";
      log("info","policy answer unavailable",{reason});
    } catch {
      log("error","policy answer unavailable",{reason:"provider_failure"});
    }
  } else log("info","policy answer unavailable",{reason:"disabled"});
  return noPolicySource(language);
}

async function saveExchange(user:NonNullable<Awaited<ReturnType<typeof context>>>,selection:string[],exchange:Exchange) {
  return withAuthConnection(async client=>{
    const identity=await client.query("select user_id from app_private.resolve_session($1,'Customer')",[user.hash]);
    if(!identity.rows[0])return false;
    if(identity.rows[0].user_id!==user.id)return false;
    const write=await client.query(`insert into app_private.catalog_account_conversations(user_id,selection,exchanges,version,conversation_id) values($1,$2,$3,1,$5)
      on conflict(user_id,conversation_id) do update set selection=excluded.selection,exchanges=catalog_account_conversations.exchanges || excluded.exchanges, updated_at=now(),
      version=catalog_account_conversations.version+1 where catalog_account_conversations.version=$4 returning version`,[user.id,selection,JSON.stringify([exchange]),user.version??0,user.conversationId??firstConversation]);
    return !!write.rows[0];
  });
}
async function context(request:Request,conversationId?:string) {
  const token=readSessionToken(request.headers.get("cookie"),"Customer");if(!token)return null;
  return withAuthConnection(async client=>{
    const identity=await client.query("select user_id from app_private.resolve_session($1,'Customer')",[tokenHash(token)]);if(!identity.rows[0])return null;
    const id=identity.rows[0].user_id;
    const result=await client.query("select conversation_id,selection,exchanges,version from app_private.catalog_account_conversations where user_id=$1 and ($2::uuid is null or conversation_id=$2) order by updated_at desc, conversation_id limit 1",[id,conversationId??null]);
    const row=result.rows[0];
    return {hash:tokenHash(token),id,conversationId:row?.conversation_id as string|undefined,selection:(row?.selection??[]) as string[],exchanges:(row?.exchanges??[]) as Exchange[],version:row?.version as number|undefined};
  });
}
export async function copilotFacts(ids?:string[]) {
  return withCatalogConnection(async client=>{
    const result=await client.query(`select p.product_id,p.current_version as product_version,coalesce(g.name_vi,v.branch) as branch,coalesce(g.criteria,'{}') as criteria,
      jsonb_build_object('name',v.name,'sku',p.sku,'category',v.category,'subcategory',cc.name_vi,
        'industries',coalesce((select jsonb_agg(i.name_vi order by i.sort_order) from app_private.product_industries pi join app_private.industries i on i.code=pi.industry_code where pi.product_id=p.product_id),'[]'),'keywords',v.keywords,'base_unit_price_vnd',v.base_unit_price_vnd,
        'min_order_quantity',v.min_order_quantity,'max_units_per_order',v.max_units_per_order,
        'colors',coalesce((select jsonb_agg(c.color_label) from app_private.product_colors c where c.product_version_id=v.product_version_id),'[]'),
        'sizes',coalesce((select jsonb_agg(s.size_label order by s.display_order) from app_private.product_sizes s where s.product_version_id=v.product_version_id),'[]'),
        'size_chart',(select jsonb_build_object('audience',sc.audience,'unit',sc.unit,'tolerance',sc.tolerance,'measurements_json',sc.measurements_json) from app_private.size_charts sc where sc.product_version_id=v.product_version_id),
        'tiers',coalesce((select jsonb_agg(jsonb_build_object('from',t.quantity_from,'to',t.quantity_to,'unit_price_vnd',t.unit_price_vnd) order by t.quantity_from) from app_private.volume_pricing_tiers t where t.product_version_id=v.product_version_id),'[]'),
        'materials',coalesce((select jsonb_agg(jsonb_build_object('label',m.material_label_snapshot,'surcharge_vnd',m.option_surcharge_vnd,'profile',to_jsonb(mp)-'material_profile_id')) from app_private.product_materials m left join app_private.material_profiles mp using(material_profile_id) where m.product_version_id=v.product_version_id),'[]'),
        'print_methods',coalesce((select jsonb_agg(jsonb_build_object('option_type',o.option_type,'option',o.option_value,'surcharge_vnd',o.option_surcharge_vnd,'method',to_jsonb(pm)-'print_method_id')) from app_private.product_options o left join app_private.print_methods pm using(print_method_id) where o.product_version_id=v.product_version_id),'[]')) as facts
      from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version
      left join app_private.catalog_categories cc on cc.code=v.subcategory_code left join app_private.compare_groups g on g.code=cc.compare_group
      where p.status='Published' and ($1::uuid[] is null or p.product_id=any($1)) order by p.product_id`,[ids??null]);
    return (result.rows as FactProduct[]).map(p=>({...p,facts:{...p.facts,name:cleanName(String(p.facts.name))} as Record<string,unknown>}));
  });
}
async function restoreLegacyComparisons(exchanges:Exchange[]) {
  const isLegacy=(turn:Exchange)=>!turn.comparison&&/^(Compare|So sánh): /i.test(turn.question);
  if(!exchanges.some(isLegacy))return exchanges;
  let catalog:FactProduct[];
  try {catalog=await copilotFacts();} catch {return exchanges;}
  const aliases=catalog.flatMap(product=>{
    const name=String(product.facts.name);
    return [...new Set([name,englishName(name)])].map(label=>({label,product:{...product,facts:{...product.facts,name:label}}}));
  });
  function match(text:string,chosen:FactProduct[]):FactProduct[][] {
    if(!text)return compareSelection(chosen)?[chosen]:[];
    if(chosen.length===3)return [];
    const matches:FactProduct[][]=[];
    for(const {label,product} of aliases){
      if(!label||chosen.some(p=>p.product_id===product.product_id))continue;
      if(text===label)matches.push(...match("",[...chosen,product]));
      else if(text.startsWith(label+", "))matches.push(...match(text.slice(label.length+2),[...chosen,product]));
      if(matches.length>1)break;
    }
    return matches;
  }
  return exchanges.map(turn=>{
    if(!isLegacy(turn))return turn;
    const matches=match(turn.question.slice(turn.question.indexOf(": ")+2),[]);
    return matches.length===1?{...turn,comparison:{products:matches[0],fromCurrentCatalog:true}}:turn;
  });
}
export async function copilot(request:Request) {
  try{
    if(!sameOrigin(request.headers.get("origin"),originFor("Customer")))return failure(403,"ORIGIN_DENIED","This request is not allowed.");
    let b:Record<string,unknown>;try{b=await readBody(request);}catch{return failure(400,"INVALID_REQUEST","Use valid bounded JSON.");}
    const action=typeof b.mode==="string"&&Object.hasOwn(chatActions,b.mode)?b.mode as ChatAction:null;
    if(Object.keys(b).some(k=>!["mode","product_ids","question","candidate_limit","language","context_product_id","conversation_id"].includes(k))||(!action&&!["compare","advisory","chat","policy","suggest","new_conversation"].includes(String(b.mode))))return failure(422,"INVALID_INPUT","Choose compare or advisory mode.");
    const question=b.question??"",limit=b.candidate_limit??4,language=b.language??"en",contextId=b.context_product_id;
    if(!["en","vi"].includes(String(language))||(contextId!==undefined&&(typeof contextId!=="string"||!uuid.test(contextId)||!["advisory","chat"].includes(String(b.mode)))))return failure(422,"INVALID_INPUT","Check the language and product context.");
    if(typeof question==="string"&&question.length>1000)return failure(422,"QUESTION_TOO_LONG",language==="vi"?"Tin nhắn quá dài. Vui lòng rút ngắn rồi gửi lại.":"Your message is too long. Shorten it and try again.");
    if(typeof question!=="string"||question.includes("\0")||typeof limit!=="number"||!Number.isInteger(limit)||limit<1||limit>8)return failure(422,"INVALID_INPUT","Check the question and candidate limit.");
    const conversationId=b.conversation_id;
    if(conversationId!==undefined&&(typeof conversationId!=="string"||!uuid.test(conversationId)))return failure(422,"INVALID_CONVERSATION","Invalid chat ID.");
    const user=await context(request,conversationId as string|undefined);
    if(!user)return failure(401,"AUTHENTICATION_REQUIRED","Sign in to use Dony AI.");
    if(b.mode==="new_conversation"){
      const conversationId=crypto.randomUUID();
      const result=await withAuthConnection(client=>client.query(
        "insert into app_private.catalog_account_conversations(user_id,conversation_id) select user_id,$2 from app_private.resolve_session($1,'Customer') returning conversation_id",
        [user.hash,conversationId],
      ));
      if(!result.rows.length)return failure(401,"AUTHENTICATION_REQUIRED","Sign in to use Dony AI.");
      return Response.json({conversation_id:conversationId,selection:[],exchanges:[]},{headers,status:201});
    }
    if(conversationId&&!user.conversationId)return failure(404,"CONVERSATION_NOT_FOUND","This chat is unavailable.");
    if(b.mode==="suggest"){
      const history=user.exchanges.slice(-5).map(({question,answer})=>({question,answer}));
      if(!history.length)return Response.json({suggestions:[]},{headers});
      let suggestions:string[]=[];
      try {
        const raw=await workflow({mode:"suggest",question:"",products:[],history,answer_language:language});
        if(Array.isArray(raw?.suggestions)){
          const normalize=(text:string)=>text.trim().toLocaleLowerCase();
          const seen=new Set(history.map(turn=>normalize(turn.question)));
          for(const item of raw.suggestions.slice(0,3)){
            if(typeof item!=="string")continue;
            const text=item.trim(),key=normalize(text);
            if(!text.endsWith("?")||text.length>140||/[\r\n]/.test(text)||seen.has(key))continue;
            seen.add(key);suggestions.push(text);
          }
        }
      } catch {
        // Suggestions are optional. A failed suggestion call does not change the saved answer.
      }
      const current=await context(request,user.conversationId);
      if(!current||current.id!==user.id)return failure(401,"AUTHENTICATION_REQUIRED","Sign in to use Dony AI.");
      return Response.json({suggestions:current.version===user.version?suggestions:[]},{headers});
    }
    if(action){
      const [label,answer]=chatActions[action][language==="vi"?"vi":"en"];
      const exchange={question:label,answer,action};
      if(!await saveExchange(user,user.selection,exchange))return failure(409,"CONVERSATION_CHANGED","Conversation changed. Please retry.");
      return Response.json({...exchange,conversation_id:user.conversationId??firstConversation},{headers});
    }
    if(b.mode!=="compare"&&!question.trim())return failure(422,"QUESTION_REQUIRED","Describe your requirements.");
    if(b.mode==="policy"||printOrderingQuestion.test(normalize(question))){
      const exchange={question,answer:await policyReply(question,language)};
      if(!await saveExchange(user,user.selection,exchange))return failure(409,"CONVERSATION_CHANGED","Conversation changed. Please retry.");
      return Response.json({conversation_id:user.conversationId??firstConversation,answer:exchange.answer,route:"policy",products:[],candidate_product_ids:[],exchange},{headers});
    }
    let mode=b.mode==="chat"&&user.exchanges.at(-1)?.action==="start_product"?"advisory":String(b.mode);
    let catalogOnly=false;
    let namedProducts:FactProduct[]=[];
    let listedCategoryCount=0;
    if(user&&question.trim()&&["chat","compare"].includes(mode)){
      const history=user.exchanges.slice(-5);
      const routed=await workflow({mode:"route",question,products:[],history:history.map(({question,answer})=>({question,answer})),answer_language:language}).catch(error=>{
        // BUG-47: without a usable label, the grounded product lane still answers or gives the fixed fallback.
        if(error instanceof UnusableAnswer)return {intent:"product"};
        if(mode!=="compare"||language!=="en")throw error;
        catalogOnly=true;
        return {intent:"compare"};
      });
      if(!routed)return failure(429,"AI_BUDGET_OR_CONCURRENCY_LIMIT","AI allowance is currently unavailable.");
      const route=(routed.intent==="policy"||routed.intent==="outside")&&isGarmentQuestion(question)?"product":routed.intent;
      if(route!=="product"&&route!=="compare"&&route!=="policy"&&route!=="outside")throw new Error("Invalid route");
      if(route==="product"||(route==="compare"&&Array.isArray(b.product_ids)&&b.product_ids.length>=2)){
        mode=Array.isArray(b.product_ids)&&b.product_ids.length>=2?"compare":"advisory";
      }else{
        let answer:string;
        if(route==="compare")answer=language==="vi"?"Chọn 2 đến 3 sản phẩm cùng loại để so sánh.":"Choose 2 or 3 products in the same category to compare.";
        else if(route==="policy")answer=await policyReply(question,language);
        else {
          answer=language==="vi"?"Mình hỗ trợ câu hỏi về Dony và mua sắm quần áo.":"I can help with shopping for garments and questions about Dony.";
          if(history.slice(-3).filter(x=>x.outOfScope).length===3){
            const {phone,email}=await companyContacts();
            answer+=` Dony: ${[phone,email].filter(Boolean).join(" · ")}`;
          }
        }
        if(!await saveExchange(user,user.selection,{question,answer,outOfScope:route==="outside"}))return failure(409,"CONVERSATION_CHANGED","Session or conversation changed. Please retry your question.");
        return Response.json({conversation_id:user.conversationId??firstConversation,answer,route,products:[],candidate_product_ids:[],exchange:{question,answer}},{headers});
      }
    }
    let products:FactProduct[],selection:string[]=[],intent:ReturnType<typeof extractIntent>&{searched?:number;matched?:number}|null=null;
    if(mode==="compare"){
      if(!Array.isArray(b.product_ids)||b.product_ids.length<2||b.product_ids.length>3||b.product_ids.some(x=>typeof x!=="string"||!uuid.test(x))||new Set(b.product_ids).size!==b.product_ids.length)return failure(422,"INVALID_SELECTION","Select 2–3 products in one category.");
      selection=b.product_ids as string[];products=await copilotFacts(selection);
      if(products.length!==selection.length)return failure(404,"PRODUCT_NOT_FOUND","A selected product is no longer available.");
      if(!compareSelection(products))return failure(422,"BRANCH_MISMATCH","Compare products in the same category.");
    }else{
      if(b.product_ids!==undefined)return failure(422,"INVALID_SELECTION","Advisory does not require a selection.");
      const catalog=await copilotFacts();
      const lookup=normalize(question.trim().replace(/[?.!]+$/,""));
      namedProducts=lookup?catalog.filter(p=>[p.facts.name,englishName(String(p.facts.name)),p.facts.sku].some(value=>typeof value==="string"&&normalize(value)===lookup)).slice(0,limit):[];
      const asksForPoloList=/\bpolo\b/.test(lookup)&&
        /\b(?:co (?:nhung |cac |loai )?(?:mau |ao )?polo(?: [a-z]+){0,3} nao|(?:liet ke|xem) (?:cac |nhung )?(?:mau |ao )?polo|(?:what|which) polo(?: shirts?)? (?:do you have|are available|can i buy)|(?:show me|list) (?:the |your |available )?polo)\b/.test(lookup);
      const categoryMatches=asksForPoloList?catalog.filter(p=>normalize(String(p.facts.category))==="polo"):[];
      if(asksForPoloList){
        listedCategoryCount=categoryMatches.length;
        products=categoryMatches.slice(0,limit);
      }else if(namedProducts.length){
        products=namedProducts;
        selection=namedProducts.map(p=>p.product_id);
      }else{
        const searchable=catalog.map(p=>({...p,sku:String(p.facts.sku),name:String(p.facts.name),category:String(p.facts.category),keywords:String(p.facts.keywords??""),colors:p.facts.colors as string[],materials:(p.facts.materials as {label:string}[]).map(m=>m.label),
          subcategory:p.facts.subcategory as string|null,industries:p.facts.industries as string[]})) as (FactProduct&SearchProduct)[];
        // MFG-04 5.6.6: intent (industry, season, priorities) is read first, then candidates are ranked by it and by fabric scores.
        intent=extractIntent(question,[...new Set(searchable.flatMap(p=>p.industries??[]))]);
        const matched=rankByIntent(searchable,question,searchable.length,intent).length;
        products=rankByIntent(searchable,question,limit,intent).map(p=>({product_id:p.product_id,product_version:p.product_version,branch:p.branch,facts:p.facts}));
        // A question asked from a product page is about that product first ("sản phẩm này").
        if(contextId){const pinned=catalog.find(p=>p.product_id===contextId);if(!pinned)return failure(404,"PRODUCT_NOT_FOUND","This product is no longer available.");products=[pinned,...products.filter(p=>p.product_id!==contextId)].slice(0,limit);selection=[contextId];}
        intent={...intent,searched:searchable.length,matched};
      }
    }
    if(language==="en")products=products.map(p=>({...p,facts:{...p.facts,name:englishName(String(p.facts.name))}}));
    const history=user&&JSON.stringify(user.selection)===JSON.stringify(selection)?user.exchanges.slice(-5):[];
    // Rule-based technical answers are written in English; Vietnamese pages get the AI answer in Vietnamese instead.
    let result=question&&mode==="compare"&&language==="en"?technicalAnswer(question,products):null;
    if(namedProducts.length){
      const answer=products.map(({facts})=>{
        const sizes=Array.isArray(facts.sizes)?facts.sizes.join(", "):"";
        const minimum=typeof facts.min_order_quantity==="number"?facts.min_order_quantity:null;
        return [
          String(facts.name),
          ...(minimum===null?[]:[language==="vi"?`Tối thiểu ${minimum} sản phẩm`:`Minimum order: ${minimum} garments`]),
          ...(sizes?[language==="vi"?`Kích cỡ: ${sizes}`:`Sizes: ${sizes}`]:[]),
        ].join(" · ");
      }).join("\n");
      const prompt=language==="vi"?"Bạn muốn biết thêm về chất liệu, giá hay in/thêu?":"Would you like to know about materials, pricing, or printing?";
      result={contract_version:1,answer:`${answer}\n\n${prompt}`,candidate_product_ids:selection,evidence:[]};
    }
    if(listedCategoryCount){
      const shown=products.length;
      const answer=language==="vi"
        ? `Danh mục hiện có ${listedCategoryCount} mẫu polo. Bên dưới là ${shown} mẫu để bạn xem chi tiết.`
        : `The catalog currently lists ${listedCategoryCount} polo products. Here are ${shown} to explore.`;
      result={contract_version:1,answer,candidate_product_ids:products.map(p=>p.product_id),evidence:[]};
    }
    if(!products.length)result={contract_version:1,answer:fallbackFor(String(language)),candidate_product_ids:[],evidence:[]};
    if(catalogOnly&&!result)return failure(503,"AI_UNAVAILABLE","AI Copilot is temporarily unavailable. Retry when ready; your selection is preserved.");
    if(!result){
      const payload={mode,question,products:products.map(({criteria:_c,...p})=>mode==="compare"?{...p,branch:p.facts.category}:p),history:history.map(({question,answer})=>({question,answer})),candidate_limit:limit,answer_language:language,context_product_id:contextId??null,compare_criteria:mode==="compare"?products[0]?.criteria??[]:[]};
      // BUG-47: an answer that fails the evidence check is asked for once more, then replaced by the fixed fallback. It never becomes a 503.
      for(let attempt=1;!result;attempt++){
        try {
          const raw=await workflow(payload);
          if(!raw&&attempt===1)return failure(429,"AI_BUDGET_OR_CONCURRENCY_LIMIT","AI allowance is currently unavailable.");
          if(!raw)throw new UnusableAnswer("No allowance for a second attempt");
          let checked;try{checked=validateAnswer(raw,products,limit);}catch{throw new UnusableAnswer("Evidence check failed");}
          result={...checked,answer:plainAnswer(checked.answer,String(language))};
        } catch(error) {
          if(!(error instanceof UnusableAnswer))throw error;
          log("info","ai answer rejected",{mode,attempt});
          if(attempt>1)result={contract_version:1,answer:fallbackFor(String(language)),candidate_product_ids:[],evidence:[]};
        }
      }
    }
    if(result.answer===fallback&&language==="en")result={...result,answer:fallbackFor("en")};
    const current=await copilotFacts(products.map(p=>p.product_id));
    if(current.length!==products.length||products.some(p=>!current.some(c=>c.product_id===p.product_id&&c.product_version===p.product_version)))return failure(409,"CATALOG_CHANGED","Products changed. Refresh the comparison.");
    const exchange={question:question||`${language==="vi"?"So sánh":"Compare"}: ${products.map(p=>p.facts.name).join(", ")}`,answer:result.answer,...(!question.trim()&&mode==="compare"?{comparison:{products}}:{})};
    const saved=await saveExchange(user,selection,exchange);if(!saved)return failure(409,"CONVERSATION_CHANGED","Session or conversation changed. Please retry your question.");
    return Response.json({...result,conversation_id:user.conversationId??firstConversation,exchange,products,...(listedCategoryCount?{route:"product"}:{}),...(intent?{intent}:{})},{headers});
  }catch(error){
    log("error","ai chat failed",{error:(error as Error).name,code:(error as {code?:string}).code});
    return failure(503,"AI_UNAVAILABLE","AI Copilot is temporarily unavailable. Retry when ready; your selection is preserved.");
  }
}

// Account history is independent of the device and session.
export async function copilotHistory(request:Request){
  try{
    const id=new URL(request.url).searchParams.get("conversation_id");
    if(id&&!uuid.test(id))return failure(422,"INVALID_CONVERSATION","Invalid chat ID.");
    const user=await context(request,id??undefined);
    if(!user)return failure(401,"AUTHENTICATION_REQUIRED","Sign in to view your chat history.");
    if(id&&!user.conversationId)return failure(404,"CONVERSATION_NOT_FOUND","This chat is unavailable.");
    const list=await withAuthConnection(client=>client.query(
      `select conversation_id, (
        select left(nullif(btrim(item->>'question'), ''), 100)
        from jsonb_array_elements(exchanges) with ordinality as message(item, position)
        where item->>'action' is null and nullif(btrim(item->>'question'), '') is not null
        order by position limit 1
      ) as title, updated_at
      from app_private.catalog_account_conversations
      where user_id=$1 and jsonb_array_length(exchanges) > 0
      order by updated_at desc, conversation_id`,
      [user.id],
    ));
    return Response.json({conversation_id:user.conversationId,selection:user.selection,exchanges:await restoreLegacyComparisons(user.exchanges),conversations:list.rows},{headers});
  }catch{return failure(503,"AI_UNAVAILABLE","Conversation history is temporarily unavailable.");}
}
