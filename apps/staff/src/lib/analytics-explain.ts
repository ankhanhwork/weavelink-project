import 'server-only';
import {withOrdersConnection} from '@weavelink/auth/orders-db';
import {sameOrigin} from '@weavelink/auth/security';
import {failure,headers,originFor,readBody} from '@weavelink/auth/server';
import {salesAdmin} from './analytics-export.ts';
import {ExportRequestError} from '../../../../packages/domain/analytics/export-request.ts';
import {asksOtherPeriod,explanationEvidence,otherPeriodAnswer,renderExplanation,sanitizeQuestion} from '../../../../packages/domain/analytics/explain.ts';
import {uuid} from './product-input.ts';

// shortcut: per-process limit, upgrade to a shared limiter if several Staff instances serve traffic.
let running=0;
const MAX_CONCURRENT=3;

/** MFG-11 US-4: explain one authorized, unexpired saved result. Nothing is stored; no prompt/answer logging. */
export async function explainAnalytics(request:Request){
  try{
    if(!sameOrigin(request.headers.get('origin'),originFor('Staff')))return failure(403,'ORIGIN_DENIED','This request is not allowed.');
    const actor=await salesAdmin(request);
    let body;try{body=await readBody(request,2048);}catch{return failure(422,'INVALID_QUESTION','Ask one question of 3–500 characters.');}
    const question=sanitizeQuestion(body.question),id=typeof body.result_id==='string'?body.result_id.toLowerCase():'';
    if(Object.keys(body).some(k=>!['result_id','question'].includes(k))||!uuid.test(id)||!question)return failure(422,'INVALID_QUESTION','Ask one question of 3–500 characters about a saved report.');
    // Re-read the saved result under the current authorization; revocation or expiry stops before any model request.
    const saved=await withOrdersConnection(async client=>{
      await client.query("select set_config('app.order_actor',$1,true),set_config('app.order_role','SalesAdmin',true)",[actor.user_id]);
      return (await client.query('select result_id,generated_at,expires_at,payload from app_private.analytics_results where result_id=$1 and expires_at>statement_timestamp()',[id])).rows[0];
    });
    if(!saved)return failure(410,'RESULT_UNAVAILABLE','This report expired or is unavailable. Refresh the report and ask again.');
    const source={result_id:saved.result_id,generated_at:saved.generated_at,expires_at:saved.expires_at,observed_until:saved.payload?.as_of??null};
    // Another period cannot be answered from this snapshot: answer deterministically, no model call.
    if(asksOtherPeriod(question))return Response.json({...otherPeriodAnswer(explanationEvidence(saved.payload)),source},{headers});
    const endpoint=process.env.MFG11_AI_URL,secret=process.env.MFG11_AI_SECRET;
    if(!endpoint||!secret)return failure(503,'AI_UNAVAILABLE','AI explanation is not configured. The report and exports remain available.');
    if(running>=MAX_CONCURRENT)return failure(429,'AI_BUSY','AI explanation is busy. Try again in a moment.');
    const evidence=explanationEvidence(saved.payload);
    running++;
    try{
      const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-WeaveLink-Secret':secret},body:JSON.stringify({contract_version:1,question,...evidence}),signal:AbortSignal.timeout(22000),redirect:'error',cache:'no-store'});
      if(!response.ok)return failure(503,'AI_UNAVAILABLE','AI explanation is temporarily unavailable. The report and exports remain available.');
      const answer=renderExplanation(await response.json(),evidence);
      return Response.json({...answer,source,hypotheses_labeled:true},{headers});
    }finally{running--;}
  }catch(error){
    return error instanceof ExportRequestError?failure(error.status,error.message,error.status===401?'Your session has ended. Please sign in again.':'Sales Admin access is required.'):failure(503,'AI_UNAVAILABLE','AI explanation is temporarily unavailable. The report and exports remain available.');
  }
}
