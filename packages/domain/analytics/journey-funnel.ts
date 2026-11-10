import {conversionFunnel} from './funnel.ts';
import {orderApprovalUnits,approvalStages,type ApprovalOrder} from './order-approval.ts';
export type JourneyFact={journey_id:string;entry_at:string;saved_at?:string|null;approved_at?:string|null;delivered_at?:string|null;checkout_at:string|null;orders:{order_id:string;created_at:string}[]};
export type EntryFact={product_entry_id:string;entry_at:string;journeys:JourneyFact[]};
export type JourneyTemplate='self_design'|'existing_design_checkout'|'design_service';
/** Only explicit normalized links enter these chains; no account/product matching. */
export function journeyFunnel(unit:'journey'|'product_entry',template:JourneyTemplate,facts:JourneyFact[]|EntryFact[],observation:Parameters<typeof conversionFunnel>[2],approvalOrders?:ApprovalOrder[]){
 if(unit==='product_entry'&&template!=='self_design')throw Error('UNSUPPORTED_ENTRY_TEMPLATE');
 const self=template==='self_design',service=template==='design_service';
 const stages=unit==='product_entry'?['Product viewed','Design started','Design saved','Checkout started','Order created']:self?['Design started','Design saved','Checkout started','Order created']:service?['Request submitted','Request approved','Design delivered','Checkout started','Order created']:['Checkout intent started','Checkout started','Order created'];
 if(approvalOrders)stages.push(...approvalStages.slice(1));
 const after=approvalStages.slice(1).map(()=>null);
 const approvals=new Map(orderApprovalUnits(approvalOrders??[],observation.observed_until).map(o=>[o.id,o]));
 const orders=new Set<string>(),journeys=new Set<string>();
 const units=facts.map(fact=>{
  const children='journeys' in fact?fact.journeys:[fact];
  let coverage:'complete'|'unknown'='complete';
  const chains=children.flatMap(j=>{
   if(journeys.has(j.journey_id))throw Error('DUPLICATE_JOURNEY_ATTRIBUTION');journeys.add(j.journey_id);
   const prefix=[...(unit==='product_entry'?[j.entry_at]:[]),...(self?[j.saved_at??null]:[]),...(service?[j.approved_at??null,j.delivered_at??null]:[]),j.checkout_at];
   const linked=j.orders.filter(o=>Date.parse(o.created_at)<=Date.parse(observation.observed_until));
   return linked.length?linked.flatMap(o=>{
    if(orders.has(o.order_id))throw Error('DUPLICATE_ORDER_ATTRIBUTION');orders.add(o.order_id);
    if(!approvalOrders)return [{milestones:[...prefix,o.created_at]}];
    const approved=approvals.get(o.order_id);
    if(!approved||approved.coverage==='unknown')coverage='unknown';
    return (approved?.chains.length?approved.chains:[{milestones:after}]).map(chain=>({milestones:[...prefix,o.created_at,...chain.milestones]}));
   }):[{milestones:[...prefix,null,...(approvalOrders?after:[])]}];
  });
  return {id:'product_entry_id' in fact?fact.product_entry_id:fact.journey_id,entry_at:fact.entry_at,coverage,chains};
 });
 return {...conversionFunnel(stages,units,observation),linked_intents:journeys.size,linked_orders:orders.size};
}
