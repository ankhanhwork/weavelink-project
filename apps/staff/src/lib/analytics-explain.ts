import 'server-only';
import {withOrdersConnection} from '@weavelink/auth/orders-db';
import {sameOrigin} from '@weavelink/auth/security';
import {failure,headers,originFor,readBody} from '@weavelink/auth/server';
import {salesAdmin} from './analytics-export.ts';
import {ExportRequestError} from '../../../../packages/domain/analytics/export-request.ts';
import {asksOtherPeriod,englishQuestion,explanationEvidence,formatFact,sanitizeQuestion} from '../../../../packages/domain/analytics/explain.ts';
import {reportAnswers,renderReportDecision} from '../../../../packages/domain/analytics/explain-catalog.ts';
import {queryMetrics,queryPeriods,renderQuery,resolvePlan} from '../../../../packages/domain/analytics/explain-query.ts';
import {createOverview} from './analytics.ts';
import {uuid} from './product-input.ts';

// shortcut: per-process limit, upgrade to a shared limiter if several Staff instances serve traffic.
let running=0;
const MAX_CONCURRENT=3;

/** MFG-11 US-4: explain one authorized, unexpired saved result, or answer from new Overview results. No prompt/answer storage or logging. */
export async function explainAnalytics(request:Request){
  try{
    if(!sameOrigin(request.headers.get('origin'),originFor('Staff')))return failure(403,'ORIGIN_DENIED','This request is not allowed.');
    const actor=await salesAdmin(request);
    let body;try{body=await readBody(request,2048);}catch{return failure(422,'INVALID_QUESTION','Ask one question of 3–500 characters.');}
    const question=sanitizeQuestion(body.question),id=typeof body.result_id==='string'?body.result_id.toLowerCase():'';
    const validSelection=(v:unknown):v is string|undefined=>v===undefined||(typeof v==='string'&&v.length<=100);
    if(Object.keys(body).some(k=>!['result_id','question','stage','waiting_state'].includes(k))||!validSelection(body.stage)||!validSelection(body.waiting_state)||!uuid.test(id)||!question)return failure(422,'INVALID_QUESTION','Ask one question of 3–500 characters about a saved report.');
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
    const endpoint=process.env.MFG11_AI_URL,secret=process.env.MFG11_AI_SECRET;
    if(!endpoint||!secret)return failure(503,'AI_UNAVAILABLE','AI explanation is not configured. The report and exports remain available.');
    if(running>=MAX_CONCURRENT)return failure(429,'AI_BUSY','AI explanation is busy. Try again in a moment.');
    const evidence=explanationEvidence(saved.payload,{stage:body.stage,waiting_state:body.waiting_state},saved.wait_sources??[]);
    const english=englishQuestion(question);
    evidence.context.response_language=english?'English':'Vietnamese';
    const catalog=reportAnswers(evidence,english,f=>formatFact(f,english));
    const actions=Array.from(catalog,([id,item])=>({id,topic:item.topic}));
    // Only Overview supports other periods and filters; Journey keeps the single-report contract.
    const now=new Date(),overview=!saved.payload.kind&&!!saved.payload.window;
    const products=overview?(saved.payload.products??[]).slice(0,100).map((p:{product_id:string;name:string},i:number)=>({id:`p${i+1}`,product_id:p.product_id,name:String(p.name).slice(0,120)})):[];
    const periods=overview?queryPeriods(now,saved.payload.window):[];
    const contract=overview?{contract_version:3,query:{metrics:queryMetrics,periods,products:products.map(({id,name}:{id:string;name:string})=>({id,name}))}}:{contract_version:2};
    running++;
    try{
      const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-WeaveLink-Secret':secret},body:JSON.stringify({...contract,question,context:evidence.context,actions}),signal:AbortSignal.timeout(22000),redirect:'error',cache:'no-store'});
      if(!response.ok)return failure(503,'AI_UNAVAILABLE','AI explanation is temporarily unavailable. The report and exports remain available.');
      let raw=await response.json();
      if(overview&&raw?.contract_version===3){
        if(raw.decision==='query'){
          const plan=resolvePlan(raw.plan,{now,periods,products,filters:saved.payload.filters});
          if(plan==='range')return Response.json({...renderReportDecision(null,catalog,english),answer_status:'unsupported',caveats:[english?'Analytics covers the last 12 months only.':'Analytics chỉ có dữ liệu trong 12 tháng gần nhất.'],source,hypotheses_labeled:true},{headers});
          if(plan){
            // The model call takes seconds: check the role again before reading new data.
            const {user_id}=await salesAdmin(request),reports=[];
            for(const query of plan.queries)reports.push(await createOverview(user_id,query));
            return Response.json({...renderQuery(plan,reports,english),source,hypotheses_labeled:true},{headers});
          }
        }
        raw={contract_version:2,decision:raw.decision,ids:raw.ids};
      }
      let answer=renderReportDecision(raw,catalog,english);
      // A classifier may select a valid metric for an unavailable period. Never relabel this snapshot.
      if(answer.answer_status==='answered'&&asksOtherPeriod(question)&&answer.findings.some(f=>f.evidence.some(item=>item.label!=='Report definition'&&item.label!=='Định nghĩa báo cáo'))){
        answer=renderReportDecision({contract_version:2,decision:'filters',ids:[]},catalog,english);
      }
      return Response.json({...answer,source,hypotheses_labeled:true},{headers});
    }finally{running--;}
  }catch(error){
    return error instanceof ExportRequestError?failure(error.status,error.message,error.status===401?'Your session has ended. Please sign in again.':'Sales Admin access is required.'):failure(503,'AI_UNAVAILABLE','AI explanation is temporarily unavailable. The report and exports remain available.');
  }
}
