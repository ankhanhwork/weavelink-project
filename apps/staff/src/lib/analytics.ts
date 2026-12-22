import 'server-only';
import {withAuthConnection,withOrdersConnection} from '@weavelink/auth/orders-db';
import {readSessionToken,tokenHash} from '@weavelink/auth/security';
import {headers,failure} from '@weavelink/auth/server';
import {ProductError,uuid} from './product-input.ts';
import {errorResponse} from './product-admin.ts';
import {reportingWindow} from '../../../../packages/domain/analytics/reporting-window.ts';
import {dailyFinancials} from '../../../../packages/domain/analytics/overview.ts';

export async function analyticsOverview(request:Request) {
  try {
    const token=readSessionToken(request.headers.get('cookie'),'Staff');
    if(!token) throw new ProductError(401,'AUTHENTICATION_REQUIRED','Please sign in.');
    // Release the auth connection before taking the orders one: nesting them exhausts the small pool under concurrent page loads.
    const identity=await withAuthConnection(async auth=>(await auth.query("select user_id,capability from app_private.resolve_session($1,'Staff')",[tokenHash(token)])).rows[0]);
    if(!identity) throw new ProductError(401,'AUTHENTICATION_REQUIRED','Your session has ended. Please sign in again.');
    if(identity.capability!=='SalesAdmin') throw new ProductError(403,'FORBIDDEN','Sales Admin access is required.');
    return await (async()=>{
      const query=new URL(request.url).searchParams;
      if(query.has('result_id')) {
        const id=query.get('result_id')!;
        if([...query.keys()].length!==1||!uuid.test(id)) throw new ProductError(422,'INVALID_RESULT','Use one valid result ID without changing its filters.');
        return withOrdersConnection(async client=>{
          await client.query("select set_config('app.order_actor',$1,true),set_config('app.order_role',$2,true)",[identity.user_id,'SalesAdmin']);
          const saved=(await client.query('select result_id,generated_at,expires_at,payload from app_private.analytics_results where result_id=$1 and expires_at>statement_timestamp()',[id])).rows[0];
          if(!saved) throw new ProductError(410,'RESULT_UNAVAILABLE','Result expired or unavailable. Apply filters to create a new result.');
          if(saved.payload.kind) throw new ProductError(422,'INCOMPATIBLE_RESULT','Open this result in its original report.');
          return Response.json({...saved.payload,result_id:saved.result_id,generated_at:saved.generated_at,expires_at:saved.expires_at,replayed:true},{headers});
        });
      }
      return Response.json(await createOverview(identity.user_id,query),{headers});
    })();
  } catch(error) {return error instanceof ProductError?errorResponse(error):failure(503,'ANALYTICS_UNAVAILABLE','Analytics is temporarily unavailable. Please retry.');}
}

/** Runs one validated Overview query for an authorized Sales Admin and saves it as an immutable result. */
export async function createOverview(userId:string,query:URLSearchParams) {
      if([...query.keys()].some(k=>!['start_date','end_date','buyer_type','product_id','organization_id'].includes(k)||query.getAll(k).length!==1)) {
        throw new ProductError(422,'INVALID_FILTER','Use supported filters once each.');
      }
      const productId=query.get('product_id'),organizationId=query.get('organization_id');
      if(organizationId!==null&&!uuid.test(organizationId))throw new ProductError(422,'INVALID_ORGANIZATION','Choose a valid buyer organization.');
      if(productId!==null&&!uuid.test(productId))throw new ProductError(422,'INVALID_PRODUCT','Choose a valid historical product.');
      const buyerType=query.get('buyer_type');
      if(buyerType!==null&&!['BusinessBuyer','Individual'].includes(buyerType)) throw new ProductError(422,'INVALID_BUYER_TYPE','Choose Business buyer or Individual.',{buyer_type:'Unsupported buyer group.'});
      let window;
      try {window=reportingWindow(new Date(),{start_date:query.get('start_date')??undefined,end_date:query.get('end_date')??undefined});}
      catch {throw new ProductError(422,'INVALID_REPORTING_RANGE','Choose a valid period within the last twelve months.',{date_range:'The end date must follow the start date and remain within the available reporting window.'});}
      return withOrdersConnection(async client=>{
        await client.query("select set_config('app.order_actor',$1,true),set_config('app.order_role',$2,true)",[userId,'SalesAdmin']);
        const products=(await client.query(`select distinct on (v.product_id) v.product_id,o.product_name_snapshot name from app_private.orders o join app_private.product_versions v using(product_version_id) order by v.product_id,o.created_at desc,o.order_id`)).rows;
        if(productId&&!products.some(p=>p.product_id===productId.toLowerCase()))throw new ProductError(422,'INVALID_PRODUCT','Choose a product in the available order history.');
        const organizations=(await client.query(`select distinct on (btrim(buyer_tax_id)) md5('VN:tax:'||btrim(buyer_tax_id))::uuid organization_id,buyer_legal_name name from app_private.orders where btrim(buyer_tax_id)<>'' order by btrim(buyer_tax_id),created_at desc,order_id`)).rows;
        if(organizationId&&!organizations.some(o=>o.organization_id===organizationId.toLowerCase()))throw new ProductError(422,'INVALID_ORGANIZATION','Choose an organization in the available order history.');
        // One statement pins counts and series to the same PostgreSQL read snapshot.
        const result=(await client.query(`with first_orders as (
          select distinct on (customer_id) order_id,customer_id,product_version_id,buyer_tax_id,created_at first_at,buyer_type from app_private.orders where created_at <= statement_timestamp() order by customer_id,created_at,order_id
        ), selected_first as (
          select f.* from first_orders f join app_private.product_versions v using(product_version_id) where ($4::uuid is null or v.product_id=$4) and ($5::uuid is null or md5('VN:tax:'||btrim(f.buyer_tax_id))::uuid=$5)
        ), cohort as (
          select o.* from app_private.orders o join app_private.product_versions v using(product_version_id) where o.created_at >= $1::timestamptz and o.created_at < $2::timestamptz and o.created_at <= statement_timestamp() and ($3::text is null or buyer_type=$3) and ($4::uuid is null or v.product_id=$4) and ($5::uuid is null or md5('VN:tax:'||btrim(o.buyer_tax_id))::uuid=$5)
        ), fin_orders as (
          select o.order_id,o.customer_id,v.product_id,o.created_at,o.status,o.product_name_snapshot,o.size_quantities,o.contract_total_vnd,o.design_fee_vnd,
            (select min(e.created_at) from app_private.order_events e where e.order_id=o.order_id and e.event_type='OrderCancelled' and e.created_at<=statement_timestamp()) cancelled_at,
            (select min(e.created_at) from app_private.order_events e where e.order_id=o.order_id and e.created_at<=statement_timestamp() and (e.event_type='ZeroBalanceCompleted'
              or (e.event_type='DemoPaymentSucceeded' and e.details->>'purpose'='BALANCE') or (e.event_type='CustomerReceiptConfirmed' and e.details->>'status'='Completed'))) completed_at
          from app_private.orders o join app_private.product_versions v using(product_version_id)
          where o.created_at <= statement_timestamp() and ($3::text is null or o.buyer_type=$3) and ($4::uuid is null or v.product_id=$4) and ($5::uuid is null or md5('VN:tax:'||btrim(o.buyer_tax_id))::uuid=$5)
        ), succeeded as (
          -- MFG-11 BR-001: a success after cancellation (late) or a repeat success for the same purpose (duplicate) is not accepted cash.
          select p.payment_attempt_id,p.order_id,p.amount_vnd,p.settled_at,
            (p.purpose='SERVICE_FEE' or f.cancelled_at is null or p.settled_at<=f.cancelled_at) and row_number() over (partition by p.order_id,p.purpose order by p.settled_at,p.payment_attempt_id)=1 accepted
          from app_private.payment_attempts p join fin_orders f using(order_id)
          where p.status='Succeeded' and p.settled_at<=statement_timestamp()
        ), refunds as (
          select r.refund_id,r.payment_attempt_id,s.order_id,s.accepted,r.amount_vnd,r.settled_at from app_private.order_refunds r join succeeded s using(payment_attempt_id)
          where r.status='Succeeded' and r.settled_at<=statement_timestamp()
        ), accepted_payments as (
          select order_id,sum(amount_vnd)::bigint amount from succeeded where accepted group by order_id
        ), accepted_refunds as (
          select order_id,sum(amount_vnd)::bigint amount from refunds where accepted group by order_id
        ), daily as (
          select (created_at at time zone 'Asia/Ho_Chi_Minh')::date as local_date,count(*)::integer orders,0::integer new_customers from cohort group by 1
          union all
          select (first_at at time zone 'Asia/Ho_Chi_Minh')::date,0::integer,count(*)::integer from selected_first where first_at >= $1::timestamptz and first_at < $2::timestamptz and ($3::text is null or buyer_type=$3) group by 1
        ), series as (
          select local_date,sum(orders)::integer orders,sum(new_customers)::integer new_customers from daily group by local_date
        ), order_projection as (
          select coalesce(jsonb_agg(jsonb_build_object(
            'order_id',c.order_id,'created_at',c.created_at,'status',c.status,'product_id',pv.product_id,
            'product_name',c.product_name_snapshot,'quantity',(select coalesce(sum(value::integer),0) from jsonb_each_text(c.size_quantities)),
            'subtotal',c.merchandise_subtotal_vnd,'discount',c.merge_discount_vnd,'shipping',c.shipping_vnd,'design_fee_vnd',c.design_fee_vnd,
            'total',c.total_vnd,'accepted_settled_amount',coalesce(ap.amount,0),'accepted_refund_amount',coalesce(ar.amount,0)
          ) order by c.created_at,c.order_id),'[]'::jsonb) rows
          from cohort c join app_private.product_versions pv using(product_version_id)
          left join accepted_payments ap using(order_id) left join accepted_refunds ar using(order_id)
        ), customer_projection as (
          select coalesce(jsonb_agg(jsonb_build_object(
            'customer_id',f.customer_id,'display_name',u.full_name,
            'masked_email',left(split_part(u.email,'@',1),1)||'***@'||split_part(u.email,'@',2),
            'first_order_date',(f.first_at at time zone 'Asia/Ho_Chi_Minh')::date,
            'order_count',(select count(*)::integer from app_private.orders x where x.customer_id=f.customer_id and x.created_at<=statement_timestamp())
          ) order by f.first_at,f.customer_id),'[]'::jsonb) rows
          from selected_first f join app_private.users u on u.user_id=f.customer_id
          where f.first_at >= $1::timestamptz and f.first_at < $2::timestamptz and ($3::text is null or f.buyer_type=$3)
        ) select (select count(*)::integer from cohort) orders,
          (select count(*)::integer from cohort where status='Cancelled') cancellations,
          (select count(*)::integer from selected_first where first_at >= $1::timestamptz and first_at < $2::timestamptz and ($3::text is null or buyer_type=$3)) new_customers,
          coalesce((select jsonb_agg(jsonb_build_object('date',local_date,'orders',orders,'new_customers',new_customers) order by local_date) from series),'[]'::jsonb) series,
          (select coalesce(jsonb_agg(jsonb_build_object('order_id',order_id,'completed_at',completed_at,'status',status,
            'product_name',product_name_snapshot,'quantity',(select sum(value::integer) from jsonb_each_text(size_quantities)),
            'total',contract_total_vnd) order by completed_at desc,order_id),'[]'::jsonb)
            from fin_orders where status='Completed' and completed_at >= $1::timestamptz and completed_at < $2::timestamptz) completed_orders,
          (select rows from order_projection) order_projection,(select rows from customer_projection) customer_projection,
          (select coalesce(jsonb_agg(jsonb_build_object('id',order_id,'customer_id',customer_id,'product_id',product_id,'created_at',created_at,'status',status,'completed_at',completed_at,'cancelled_at',cancelled_at,'contract_total_vnd',contract_total_vnd,'design_fee_vnd',design_fee_vnd)),'[]'::jsonb) from fin_orders) fin_orders,
          (select coalesce(jsonb_agg(jsonb_build_object('id',payment_attempt_id,'order_id',order_id,'amount_vnd',amount_vnd,'settled_at',settled_at,'accepted',accepted)),'[]'::jsonb) from succeeded) fin_payments,
          (select coalesce(jsonb_agg(jsonb_build_object('id',refund_id,'payment_id',payment_attempt_id,'amount_vnd',amount_vnd,'settled_at',settled_at)),'[]'::jsonb) from refunds) fin_refunds,
          statement_timestamp() as_of`,[window.start_at,window.end_at_exclusive,buyerType,productId,organizationId])).rows[0];
        const finance=financials(window,new Date(result.as_of).toISOString(),result.fin_orders,result.fin_payments,result.fin_refunds);
        // The same facts split by product, so each additive column sums to the report total.
        const productOf=new Map<string,string>(result.fin_orders.map((o:FinOrder)=>[o.id,o.product_id])),orderOf=new Map<string,string>(result.fin_payments.map((p:FinPayment)=>[p.id,p.order_id]));
        const byProduct=products.map(({product_id,name})=>{
          const placed=result.order_projection.filter((o:{product_id:string})=>o.product_id===product_id);
          const money=finance.available?financials(window,new Date(result.as_of).toISOString(),result.fin_orders.filter((o:FinOrder)=>o.product_id===product_id),
            result.fin_payments.filter((p:FinPayment)=>productOf.get(p.order_id)===product_id),result.fin_refunds.filter((f:FinRefund)=>productOf.get(orderOf.get(f.payment_id)??'')===product_id)).totals:null;
          return {product_id,name,orders:placed.length,cancellations:placed.filter((o:{status:string})=>o.status==='Cancelled').length,...(money??{revenue_vnd:null,cash_vnd:null,design_fee_revenue_vnd:null})};
        });
        const payload={window,by_product:byProduct,filters:{buyer_type:buyerType,product_id:productId?.toLowerCase()??null,organization_id:organizationId?.toLowerCase()??null},products,organizations,as_of:result.as_of,definition_version:'mfg11-overview-financial-v5',source_watermark:result.as_of,supported_datasets:finance.available?['revenue','orders','customers']:['orders','customers'],dataset:'Development / synthetic classroom data',
          metrics:{orders:result.orders,cancellations:result.cancellations,new_customers:result.new_customers,...(finance.available?finance.totals:{revenue_vnd:null,cash_vnd:null,design_fee_revenue_vnd:null})},
          series:finance.available?mergeSeries(result.series,finance.rows):result.series,coverage:{orders:'Current database order history; imported or missing historical orders are not reconstructed.',financial:finance.coverage,journey:'unavailable'},
          limitations:[finance.coverage,'Revenue is the signed contract total recognized at completion, less successful refunds of completed orders. Net cash is accepted deposits, balances and cancellation service fees by settlement time less their successful refunds by refund time. A payment that succeeds after cancellation (late) or repeats a purpose already paid (duplicate) is excluded together with its refund. Design fees are included in revenue, not added again. Payments are internally simulated.','New customers means first submitted order in the available Dony order history, not registrations.','Revenue, orders and customers have pinned export projections. AI explanations use only saved results.']
        };
        const projection={completed_orders:result.completed_orders,orders:result.order_projection,customers:result.customer_projection,...(finance.available?{revenue:finance.rows}:{})};
        const saved=(await client.query('insert into app_private.analytics_results(payload,source_projection) values ($1::jsonb,$2::jsonb) returning result_id,generated_at,expires_at',[JSON.stringify(payload),JSON.stringify(projection)])).rows[0];
        return {...payload,...saved,replayed:false};
      });
}

type FinOrder={id:string;customer_id:string;product_id:string;created_at:string;status:string;completed_at:string|null;cancelled_at:string|null;contract_total_vnd:number|string|null;design_fee_vnd:number|string|null};
type FinPayment={id:string;order_id:string;amount_vnd:number|string;settled_at:string;accepted:boolean};
type FinRefund={id:string;payment_id:string;amount_vnd:number|string;settled_at:string};
// MFG-11 BR-001 facts from one pinned statement; missing prerequisites are disclosed, never fabricated.
export function financials(window:{start_at:string;end_at_exclusive:string},asOf:string,orders:FinOrder[],payments:FinPayment[],refunds:FinRefund[]){
  const iso=(v:string|null)=>v===null?null:new Date(v).toISOString();
  let missing=0;
  const facts=orders.map(o=>{
    const completed=o.status==='Completed'&&o.completed_at!==null&&o.contract_total_vnd!==null;
    if(o.status==='Completed'&&!completed)missing++;
    return {id:o.id,customerId:o.customer_id,productId:o.product_id,createdAt:iso(o.created_at)!,completedAt:completed?iso(o.completed_at):null,cancelledAt:iso(o.cancelled_at),
      contractTotalVnd:completed?Number(o.contract_total_vnd):0,designFeeVnd:completed?Number(o.design_fee_vnd??0):0};
  });
  const paymentFacts=payments.map(p=>({id:p.id,orderId:p.order_id,amountVnd:Number(p.amount_vnd),settledAt:iso(p.settled_at)!,accepted:p.accepted}));
  const byId=new Map(facts.map(o=>[o.id,o])),payById=new Map(paymentFacts.map(p=>[p.id,p]));
  // Refunding a completed order needs a recorded design-fee component, which no current source provides.
  const start=Date.parse(window.start_at),end=Date.parse(window.end_at_exclusive),cutoff=Date.parse(asOf);
  const afterCompletion=refunds.filter(refund=>{
    const settled=Date.parse(refund.settled_at),payment=payById.get(refund.payment_id);
    if(!payment?.accepted||settled<start||settled>=end||settled>cutoff)return false;
    const completed=byId.get(payment.orderId)?.completedAt;
    return completed!=null&&Date.parse(completed)<=settled;
  }).length;
  if(afterCompletion)return {available:false as const,coverage:`Financial totals unavailable: ${afterCompletion} refund(s) of completed orders lack a recorded design-fee component.`,rows:[],totals:null};
  const daily=dailyFinancials(window,asOf,facts,paymentFacts,refunds.map(r=>({id:r.id,paymentId:r.payment_id,amountVnd:Number(r.amount_vnd),designFeeVnd:0,settledAt:iso(r.settled_at)!})));
  return {available:true as const,coverage:missing?`Incomplete: ${missing} Completed order(s) lack completion evidence or a contract total and are excluded from revenue.`:'Complete for the available simulated payment, refund and completion records.',...daily};
}
function mergeSeries(series:{date:string;orders:number;new_customers:number}[],money:{date:string;value:number;cash_collected_vnd:number;design_fee_revenue_vnd:number}[]){
  const byDate=new Map(series.map(d=>[d.date,{...d,revenue_vnd:0,cash_vnd:0,design_fee_revenue_vnd:0}]));
  for(const m of money)if(m.value||m.cash_collected_vnd||m.design_fee_revenue_vnd||byDate.has(m.date))byDate.set(m.date,{...(byDate.get(m.date)??{date:m.date,orders:0,new_customers:0}),revenue_vnd:m.value,cash_vnd:m.cash_collected_vnd,design_fee_revenue_vnd:m.design_fee_revenue_vnd});
  return [...byDate.values()].sort((a,b)=>a.date.localeCompare(b.date));
}
