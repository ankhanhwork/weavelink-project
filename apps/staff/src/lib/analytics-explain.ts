import 'server-only';
import {withOrdersConnection} from '@weavelink/auth/orders-db';
import {sameOrigin} from '@weavelink/auth/security';
import {failure,headers,originFor,readBody} from '@weavelink/auth/server';
import {salesAdmin} from './analytics-export.ts';
import {ExportRequestError} from '../../../../packages/domain/analytics/export-request.ts';
import {asksOtherPeriod,englishQuestion,explanationEvidence,formatFact,sanitizeQuestion} from '../../../../packages/domain/analytics/explain.ts';
import {reportAnswers,renderReportDecision} from '../../../../packages/domain/analytics/explain-catalog.ts';
import {requestedStageCounts,planProblem,proposeQuery,queryMetrics,queryPeriods,queryStages,queryStates,renderQuery,resolvePlan,type QueryPlan} from '../../../../packages/domain/analytics/explain-query.ts';
import {saveExchange} from './analytics-conversations.ts';
import {createOverview} from './analytics.ts';
import {createFunnel} from './analytics-funnel.ts';
import {ProductError,uuid} from './product-input.ts';

// shortcut: per-process limit, upgrade to a shared limiter if several Staff instances serve traffic.
let running=0;
const MAX_CONCURRENT=3;

/** MFG-11 US-4: explain one authorized, unexpired saved result, or propose and run allowlisted queries. Answers are saved only to the asker's own chat; nothing is logged. */
export async function explainAnalytics(request:Request){
  try{
    if(!sameOrigin(request.headers.get('origin'),originFor('Staff')))return failure(403,'ORIGIN_DENIED','This request is not allowed.');
    const actor=await salesAdmin(request);
    let body;try{body=await readBody(request,8192);}catch{return failure(422,'INVALID_QUESTION','Ask one question of 3–500 characters.');}
    const question=sanitizeQuestion(body.question),id=typeof body.result_id==='string'?body.result_id.toLowerCase():'';
    const validSelection=(v:unknown):v is string|undefined=>v===undefined||(typeof v==='string'&&v.length<=100);
    if(Object.keys(body).some(k=>!['result_id','question','stage','waiting_state','history','plan','conversation_id'].includes(k))||!validSelection(body.stage)||!validSelection(body.waiting_state)||!uuid.test(id)||!question||(body.conversation_id!==undefined&&(typeof body.conversation_id!=='string'||!uuid.test(body.conversation_id)))||(body.history!==undefined&&(!Array.isArray(body.history)||body.history.length>3)))return failure(422,'INVALID_QUESTION','Ask one question of 3–500 characters about a saved report.');
    // Re-read the saved result under the current authorization; revocation or expiry stops before any model request.
    const saved=await withOrdersConnection(async client=>{
      await client.query("select set_config('app.order_actor',$1,true),set_config('app.order_role','SalesAdmin',true)",[actor.user_id]);
      return (await client.query(`select result_id,generated_at,expires_at,payload,
        case when $2::text is not null then (select jsonb_agg(to_jsonb(grouped)) from (
          select item->>'responsible' responsible,item->>'source' source,count(*)::int count
          from jsonb_array_elements(source_projection->'waiting') item where item->>'status'=$2
          group by 1,2) grouped) end as wait_sources
        from app_private.analytics_results where result_id=$1 and expires_at>statement_timestamp()`,[id,body.waiting_state??null])).rows[0];
    });
    if(!saved)return failure(410,'RESULT_UNAVAILABLE','This report expired or is unavailable. Refresh the report and ask again.');
    const source={result_id:saved.result_id,generated_at:saved.generated_at,expires_at:saved.expires_at,observed_until:saved.payload?.as_of??null};
    if(running>=MAX_CONCURRENT)return failure(429,'AI_BUSY','AI explanation is busy. Try again in a moment.');
    const evidence=explanationEvidence(saved.payload,{stage:body.stage,waiting_state:body.waiting_state},saved.wait_sources??[]);
    const english=englishQuestion(question);
    evidence.context.response_language=english?'English':'Vietnamese';
    const catalog=reportAnswers(evidence,english,f=>formatFact(f,english));
    const actions=Array.from(catalog,([id,item])=>({id,topic:item.topic}));
    // Overview and order conversion can query other contexts; journey-intent reports keep the single-report contract.
    const now=new Date(),payload=saved.payload,kind=payload.kind==='order_approval_funnel'?'funnel':!payload.kind&&payload.window?'overview':null;
    const products=kind?(payload.products??[]).slice(0,100).map((p:{product_id:string;name:string},i:number)=>({id:`p${i+1}`,product_id:p.product_id,name:String(p.name).slice(0,120)})):[];
    const periods=kind?queryPeriods(now,payload.window):[];
    const resolve=(plan:unknown)=>kind?resolvePlan(plan,{now,periods,products,filters:payload.filters??{},kind,window:payload.window,observation:payload.observation}):null;
    const page=payload.kind==='intent_funnel'?'/intents':payload.kind?'/journey':'';
    const href=`/admin/analytics${page}?${new URLSearchParams({result_id:id,...(body.stage?{stage:body.stage}:{}),...(body.waiting_state?{waiting:body.waiting_state}:{})})}`;
    const reply=async(result:{answer_status:string})=>{
      const answer={...result,source:{...source,href},hypotheses_labeled:true};
      // A proposal is not an answer yet: only its confirmed result is saved.
      if(!body.conversation_id||result.answer_status==='proposal')return Response.json(answer,{headers});
      return Response.json({...answer,saved:await saveExchange(actor.user_id,body.conversation_id as string,{question,answer})},{headers});
    };
    const stages=kind==='funnel'?requestedStageCounts(question):[];
    const stageCounts=()=>{
      const ids=stages.map(stage=>actions.find(a=>a.topic===stage+': count')?.id);
      // The normal validator rejects the entire selection if any saved count is unavailable.
      return renderReportDecision({contract_version:2,decision:'answer',ids},catalog,english);
    };
    const run=async(plan:QueryPlan,userId:string)=>{
      if(plan.sameContext&&plan.report==='funnel'&&stages.length)return reply(stageCounts());
      // The open report already holds this context: answer from it, without refreshing its figures.
      if(plan.sameContext&&(plan.report!=='ranking'||payload.by_product))return reply(renderQuery(plan,[{...payload,...source}],english));
      const reports=[],create=plan.report==='funnel'||plan.report==='waiting'?createFunnel:createOverview;
      for(const query of plan.queries)reports.push(await create(userId,query));
      return reply(renderQuery(plan,reports,english));
    };
    running++;
    try{
      // The Sales Admin confirmed a proposal: the plan is untrusted input, so it passes the same checks. No model call.
      if(body.plan!==undefined){
        const plan=resolve(body.plan);
        if(!plan)return failure(422,'INVALID_PLAN','This request can no longer be run. Ask the question again.');
        return typeof plan==='string'?await reply(planProblem(plan,english)):await run(plan,actor.user_id);
      }
      const endpoint=process.env.MFG11_AI_URL,secret=process.env.MFG11_AI_SECRET;
      if(!endpoint||!secret)return failure(503,'AI_UNAVAILABLE','AI explanation is not configured. The report and exports remain available.');
      const history=(body.history as unknown[]??[]).map(sanitizeQuestion).filter(Boolean);
      const contract=kind?{contract_version:3,history,query:{report:kind,metrics:queryMetrics,periods,products:products.map(({id,name}:{id:string;name:string})=>({id,name})),stages:queryStages,states:queryStates}}:{contract_version:2};
      const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-WeaveLink-Secret':secret},body:JSON.stringify({...contract,question,context:evidence.context,actions}),signal:AbortSignal.timeout(22000),redirect:'error',cache:'no-store'});
      if(!response.ok)return failure(503,'AI_UNAVAILABLE','AI explanation is temporarily unavailable. The report and exports remain available.');
      let raw=await response.json();
      if(kind&&raw?.contract_version===3){
        if(raw.decision==='filters')return await reply(planProblem('breakdown',english));
        if(raw.decision==='query'){
          const plan=resolve(raw.plan);
          if(typeof plan==='string')return await reply(planProblem(plan,english));
          // The model call takes seconds: check the role again before reading or offering data.
          if(plan){const {user_id}=await salesAdmin(request);return plan.sameContext?await run(plan,user_id):await reply(proposeQuery(plan,payload.products??[],english));}
        }
        raw={contract_version:2,decision:raw.decision,ids:raw.ids};
      }
      let answer=renderReportDecision(raw,catalog,english);
      if(answer.answer_status==='answered'&&stages.length)answer=stageCounts();
      // A classifier may select a valid metric for an unavailable period. Never relabel this snapshot.
      if(answer.answer_status==='answered'&&asksOtherPeriod(question)&&answer.findings.some(f=>f.evidence.some(item=>item.label!=='Report definition'&&item.label!=='Định nghĩa báo cáo'))){
        answer=renderReportDecision({contract_version:2,decision:'filters',ids:[]},catalog,english);
      }
      return await reply(answer);
    }finally{running--;}
  }catch(error){
    if(error instanceof ProductError)return failure(error.status,error.code,error.message);
    return error instanceof ExportRequestError?failure(error.status,error.message,error.status===401?'Your session has ended. Please sign in again.':'Sales Admin access is required.'):failure(503,'AI_UNAVAILABLE','AI explanation is temporarily unavailable. The report and exports remain available.');
  }
}
