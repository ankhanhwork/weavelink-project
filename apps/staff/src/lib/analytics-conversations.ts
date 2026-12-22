import 'server-only';
import type {PoolClient} from 'pg';
import {withOrdersConnection} from '@weavelink/auth/orders-db';
import {failure,headers} from '@weavelink/auth/server';
import {salesAdmin} from './analytics-export.ts';
import {ExportRequestError} from '../../../../packages/domain/analytics/export-request.ts';
import {uuid} from './product-input.ts';

const asOwner=<T>(userId:string,operation:(client:PoolClient)=>Promise<T>)=>withOrdersConnection(async client=>{
  await client.query("select set_config('app.order_actor',$1,true),set_config('app.order_role','SalesAdmin',true)",[userId]);
  return operation(client);
});

/** Appends one answered question to the account's own chat. The answer is still delivered when saving fails. */
export async function saveExchange(userId:string,conversationId:string,exchange:object){
  try{
    await asOwner(userId,client=>client.query(`insert into app_private.analytics_conversations(user_id,conversation_id,exchanges) values($1,$2,$3)
      on conflict(user_id,conversation_id) do update set exchanges=analytics_conversations.exchanges || excluded.exchanges,updated_at=now()`,[userId,conversationId,JSON.stringify([exchange])]));
    return true;
  }catch{return false;}
}

/** The requested chat, or the latest one, plus the account's list. An unsaved new chat reads as empty. */
export async function analyticsConversations(request:Request){
  try{
    const {user_id}=await salesAdmin(request),id=new URL(request.url).searchParams.get('conversation_id');
    if(id!==null&&!uuid.test(id))return failure(422,'INVALID_CONVERSATION','Invalid chat ID.');
    return await asOwner(user_id,async client=>{
      const chat=(await client.query('select conversation_id,exchanges from app_private.analytics_conversations where user_id=$1 and ($2::uuid is null or conversation_id=$2) order by updated_at desc,conversation_id limit 1',[user_id,id])).rows[0];
      const list=await client.query("select conversation_id,exchanges->0->>'question' as title,updated_at from app_private.analytics_conversations where user_id=$1 order by updated_at desc,conversation_id",[user_id]);
      return Response.json({conversation_id:chat?.conversation_id??id,exchanges:chat?.exchanges??[],conversations:list.rows},{headers});
    });
  }catch(error){
    if(error instanceof ExportRequestError)return failure(error.status,error.message,error.status===401?'Your session has ended. Please sign in again.':'Sales Admin access is required.');
    return failure(503,'HISTORY_UNAVAILABLE','Chat history is temporarily unavailable.');
  }
}
