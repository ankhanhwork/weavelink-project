import "server-only";
import {withAuthConnection,withCatalogConnection} from "@weavelink/auth/catalog-db";
import {readSessionToken,tokenHash,sameOrigin} from "@weavelink/auth/security";
import {failure,headers,originFor,readBody} from "@weavelink/auth/server";
import {compareSelection,fallback,fallbackFor,validateAnswer,technicalAnswer} from "./copilot-contract.ts";
import type {FactProduct} from "./copilot-contract.ts";
import {extractIntent,rankByIntent} from "./product-search.ts";
import type {SearchProduct} from "./product-search.ts";
import {reserveAiCall,releaseAiCall} from "./copilot-budget.ts";
import {cleanName} from "./catalog-presentation.ts";
import {displayName} from "./catalog-styles.ts";
import {enLabels} from "../../../../packages/auth/src/en-labels.ts";
// Catalogue names are stored in Vietnamese; English answers use the same English name the page shows.
const englishName=(name:string)=>{const shown=displayName(name);return enLabels[shown]??enLabels[name]??shown;};
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
type Exchange={question:string;answer:string};
async function context(request:Request) {
  const token=readSessionToken(request.headers.get("cookie"),"Customer");if(!token)return null;
  return withAuthConnection(async client=>{
    const identity=await client.query("select user_id from app_private.resolve_session($1,'Customer')",[tokenHash(token)]);if(!identity.rows[0])return null;
    await client.query("delete from app_private.catalog_conversations where expires_at<=now()");
    const result=await client.query(`select s.session_id,c.selection,c.exchanges,c.version from app_private.sessions s left join app_private.catalog_conversations c using(session_id) where s.token_hash=$1`,[`Customer:${tokenHash(token)}`]);
    const row=result.rows[0];return row?{hash:tokenHash(token),id:row.session_id,selection:(row.selection??[]) as string[],exchanges:(row.exchanges??[]) as Exchange[],version:row.version as number|undefined}:null;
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
        'print_methods',coalesce((select jsonb_agg(jsonb_build_object('option',o.option_value,'surcharge_vnd',o.option_surcharge_vnd,'method',to_jsonb(pm)-'print_method_id')) from app_private.product_options o left join app_private.print_methods pm using(print_method_id) where o.product_version_id=v.product_version_id),'[]')) as facts
      from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version
      left join app_private.catalog_categories cc on cc.code=v.subcategory_code left join app_private.compare_groups g on g.code=cc.compare_group
      where p.status='Published' and ($1::uuid[] is null or p.product_id=any($1)) order by p.product_id`,[ids??null]);
    return (result.rows as FactProduct[]).map(p=>({...p,facts:{...p.facts,name:cleanName(String(p.facts.name))} as Record<string,unknown>}));
  });
}
export async function copilot(request:Request) {
  try{
    if(!sameOrigin(request.headers.get("origin"),originFor("Customer")))return failure(403,"ORIGIN_DENIED","This request is not allowed.");
    let b:Record<string,unknown>;try{b=await readBody(request);}catch{return failure(400,"INVALID_REQUEST","Use valid bounded JSON.");}
    if(Object.keys(b).some(k=>!["mode","product_ids","question","candidate_limit","language","context_product_id"].includes(k))||!["compare","advisory"].includes(String(b.mode)))return failure(422,"INVALID_INPUT","Choose compare or advisory mode.");
    const question=b.question??"",limit=b.candidate_limit??4,language=b.language??"en",contextId=b.context_product_id;
    if(!["en","vi"].includes(String(language))||(contextId!==undefined&&(typeof contextId!=="string"||!uuid.test(contextId)||b.mode!=="advisory")))return failure(422,"INVALID_INPUT","Check the language and product context.");
    if(typeof question!=="string"||question.length>1000||question.includes("\0")||typeof limit!=="number"||!Number.isInteger(limit)||limit<1||limit>8)return failure(422,"INVALID_INPUT","Check the question and candidate limit.");
    const user=await context(request);
    if((question.trim()||b.mode==="advisory")&&!user)return failure(401,"AUTHENTICATION_REQUIRED","Sign in to ask a question.");
    if(b.mode==="advisory"&&!question.trim())return failure(422,"QUESTION_REQUIRED","Describe your requirements.");
    let products:FactProduct[],selection:string[]=[],intent:ReturnType<typeof extractIntent>&{searched?:number;matched?:number}|null=null;
    if(b.mode==="compare"){
      if(!Array.isArray(b.product_ids)||b.product_ids.length<2||b.product_ids.length>4||b.product_ids.some(x=>typeof x!=="string"||!uuid.test(x))||new Set(b.product_ids).size!==b.product_ids.length)return failure(422,"INVALID_SELECTION","Select 2–4 products in one branch.");
      selection=b.product_ids as string[];products=await copilotFacts(selection);
      if(products.length!==selection.length)return failure(404,"PRODUCT_NOT_FOUND","A selected product is no longer available.");
      if(!compareSelection(products))return failure(422,"BRANCH_MISMATCH","Compare products in the same compare group.");
    }else{
      if(b.product_ids!==undefined)return failure(422,"INVALID_SELECTION","Advisory does not require a selection.");
      const catalog=await copilotFacts();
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
    if(language==="en")products=products.map(p=>({...p,facts:{...p.facts,name:englishName(String(p.facts.name))}}));
    const history=user&&JSON.stringify(user.selection)===JSON.stringify(selection)?user.exchanges.slice(-5):[];
    // Rule-based technical answers are written in English; Vietnamese pages get the AI answer in Vietnamese instead.
    let result=question&&b.mode==="compare"&&language==="en"?technicalAnswer(question,products):null;
    if(!products.length)result={contract_version:1,answer:fallbackFor(String(language)),candidate_product_ids:[],evidence:[]};
    if(!result){
      const endpoint=process.env.MFG04_AI_URL,secret=process.env.MFG04_AI_SECRET;
      if(!endpoint||!secret||new URL(endpoint).protocol!=="https:")return failure(503,"AI_NOT_CONFIGURED","AI Copilot is not configured. Your selection is preserved.");
      const reservation=await reserveAiCall(endpoint);
      if(!reservation)return failure(429,"AI_BUDGET_OR_CONCURRENCY_LIMIT","AI allowance is disabled/exhausted or two requests are already running. No automatic retry is made.");
      try{
        const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json","X-WeaveLink-Secret":secret},body:JSON.stringify({contract_version:1,mode:b.mode,question,products:products.map(({criteria:_c,...p})=>p),history,candidate_limit:limit,answer_language:language,context_product_id:contextId??null,compare_criteria:b.mode==="compare"?products[0]?.criteria??[]:[]}),signal:AbortSignal.timeout(15000),redirect:"error",cache:"no-store"});
        if(!response.ok)throw new Error("Workflow unavailable");
        result=validateAnswer(await readBody(response,65536),products,limit);
      }finally{await releaseAiCall(reservation);}
    }
    if(result.answer===fallback&&language==="en")result={...result,answer:fallbackFor("en")};
    const current=await copilotFacts(products.map(p=>p.product_id));
    if(current.length!==products.length||products.some(p=>!current.some(c=>c.product_id===p.product_id&&c.product_version===p.product_version)))return failure(409,"CATALOG_CHANGED","Products changed. Refresh the comparison.");
    if(user&&question.trim()){
      const saved=await withAuthConnection(async client=>{
        const identity=await client.query("select user_id from app_private.resolve_session($1,'Customer')",[user.hash]);if(!identity.rows[0])return false;
        const exchanges=[...history,{question,answer:result!.answer}].slice(-5);
        const write=await client.query(`insert into app_private.catalog_conversations(session_id,selection,exchanges,version,expires_at) values($1,$2,$3,1,now()+interval '30 minutes')
          on conflict(session_id) do update set selection=excluded.selection,exchanges=excluded.exchanges,version=catalog_conversations.version+1,expires_at=excluded.expires_at where catalog_conversations.version=$4 returning version`,[user.id,selection,JSON.stringify(exchanges),user.version??0]);return !!write.rows[0];
      });if(!saved)return failure(409,"CONVERSATION_CHANGED","Session or conversation changed. Please retry your question.");
    }
    return Response.json({...result,products,...(intent?{intent}:{})},{headers});
  }catch{return failure(503,"AI_UNAVAILABLE","AI Copilot is temporarily unavailable. Retry when ready; your selection is preserved.");}
}

// Restores the signed-in customer's last five exchanges (30-minute window) when the panel reopens.
export async function copilotHistory(request:Request){
  try{const user=await context(request);if(!user)return Response.json({selection:[],exchanges:[]},{headers});
    return Response.json({selection:user.selection,exchanges:user.exchanges.slice(-5)},{headers});}
  catch{return failure(503,"AI_UNAVAILABLE","Conversation history is temporarily unavailable.");}
}
