import type {orderApprovalFunnel} from './order-approval.ts';
import type {orderWaiting} from './waiting.ts';

/** Export only aggregate facts from the same calculation used by the chart. */
export function approvalExportRows(report:ReturnType<typeof orderApprovalFunnel>&{waiting?:ReturnType<typeof orderWaiting>['summary']}){
 const rows:Record<string,string|number|null>[]=report.stages.map(stage=>({
  scope:report.scope,template:'Order lifecycle',unit:'order',row_kind:'conversion_stage',...stage,
  observation_mode:report.observation.mode,
  follow_up_days:report.observation.mode==='fixed_follow_up'?report.observation.follow_up_days:null,
  observed_until:report.observation.observed_until,
  entries:report.entries,eligible:report.eligible,immature:report.immature,unknown_coverage:report.unknown_coverage,
  eligible_entry_from:report.eligible_entry_from,eligible_entry_through:report.eligible_entry_through,
  product_label:'All products',buyer_segment:'All buyer segments',
  current_state:null,current_state_order_count:null,open_wait_median_seconds:null,open_wait_min_seconds:null,open_wait_max_seconds:null,open_wait_sample_size:null,unknown_wait_count:null,waiting_status:report.waiting?'See separate current_state rows':'Unavailable in this saved report',
 }));
 if(report.waiting)for(const group of report.waiting.groups)rows.push({
  ...rows[0],row_kind:'current_state',stage:null,count:null,entry_denominator:null,previous_denominator:null,overall_conversion:null,step_conversion:null,not_yet_progressed:null,transition_median_seconds:null,transition_sample_size:null,
  current_state:group.status,current_state_order_count:group.count,open_wait_median_seconds:group.median_seconds,open_wait_min_seconds:group.min_seconds,open_wait_max_seconds:group.max_seconds,open_wait_sample_size:group.timed_count,unknown_wait_count:group.unknown_wait_count,
  waiting_status:group.terminal?'Terminal':group.unknown_wait_count?'Incomplete timing coverage':'Complete',
 });
 return rows;
}
