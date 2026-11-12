// MFG-11 §5.3: input chains must already have validated ownership and immutable attribution.
export type FunnelUnit = {
  id: string;
  entry_at: string;
  coverage: 'complete' | 'unknown';
  // Each chain belongs to one journey and, after creation, one order. Never merge sibling chains.
  chains: {milestones: (string | null)[]}[];
};
type Observation = {mode: 'as_of'; observed_until: string} | {mode: 'fixed_follow_up'; observed_until: string; follow_up_days: number};
const timestamp = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(value) || !Number.isFinite(Date.parse(value))) throw Error('INVALID_FUNNEL_TIMESTAMP');
  return Date.parse(value);
};
const median = (values: number[]) => {
  if (!values.length) return null;
  values.sort((a,b)=>a-b);
  const middle=Math.floor(values.length/2);
  return values.length%2?values[middle]:(values[middle-1]+values[middle])/2;
};

/** One eligible population for every stage; absence of success never removes an entrant. */
export function conversionFunnel(stages: string[], units: FunnelUnit[], observation: Observation) {
  if (stages.length<2 || stages.some(s=>!s) || new Set(stages).size!==stages.length) throw Error('INVALID_FUNNEL_STAGES');
  if (!['as_of','fixed_follow_up'].includes(observation.mode)) throw Error('INVALID_OBSERVATION_MODE');
  if (observation.mode==='fixed_follow_up' && (!Number.isInteger(observation.follow_up_days)||observation.follow_up_days<1||observation.follow_up_days>366)) throw Error('INVALID_FOLLOW_UP');
  const observed=timestamp(observation.observed_until),ids=new Set<string>();
  const counts=stages.map(()=>0),durations=stages.map(()=>[] as number[]);
  let entries=0,eligible=0,immature=0,unknown=0;
  let firstEligible:number|null=null,lastEligible:number|null=null;
  for (const unit of units) {
    if (!unit.id || ids.has(unit.id)) throw Error('DUPLICATE_FUNNEL_UNIT');
    ids.add(unit.id);
    if (!['complete','unknown'].includes(unit.coverage)) throw Error('INVALID_FUNNEL_COVERAGE');
    const entry=timestamp(unit.entry_at);
    if (entry>observed) continue;
    entries++;
    if (unit.coverage==='unknown') {unknown++;continue;}
    // Asia/Ho_Chi_Minh has a fixed UTC+07 offset: calendar-day addition preserves local time.
    const cutoff=observation.mode==='fixed_follow_up'?entry+observation.follow_up_days*86400000:observed;
    if (cutoff>observed) {immature++;continue;}
    const chains=unit.chains.map(chain=>{
      if (chain.milestones.length!==stages.length-1) throw Error('INVALID_FUNNEL_CHAIN');
      return [entry,...chain.milestones.map(value=>value===null?null:timestamp(value))];
    });
    // Missing prerequisites or reversed evidence are coverage gaps, never repaired into conversions.
    if (chains.some(chain=>chain.some((value,i)=>value!==null&&i>0&&(chain[i-1]===null||value<chain[i-1]!)))) {unknown++;continue;}
    eligible++;counts[0]++;
    firstEligible=firstEligible===null?entry:Math.min(firstEligible,entry);
    lastEligible=lastEligible===null?entry:Math.max(lastEligible,entry);
    for(let i=1;i<stages.length;i++) {
      const qualifying=chains.filter(chain=>chain.slice(0,i+1).every(value=>value!==null&&value<=cutoff));
      if (!qualifying.length) break;
      counts[i]++;
      // Select the earliest completed prefix; its preceding stage comes from that same chain.
      qualifying.sort((a,b)=>a[i]!-b[i]! || a[i-1]!-b[i-1]!);
      durations[i].push((qualifying[0][i]!-qualifying[0][i-1]!)/1000);
    }
  }
  return {
    observation,scope:'Authenticated customers only',entries,eligible,
    immature:observation.mode==='fixed_follow_up'?immature:null,unknown_coverage:unknown,
    eligible_entry_from:firstEligible===null?null:new Date(firstEligible).toISOString(),
    eligible_entry_through:lastEligible===null?null:new Date(lastEligible).toISOString(),
    stages:stages.map((stage,i)=>({stage,count:counts[i],entry_denominator:eligible,
      previous_denominator:i?counts[i-1]:null,
      overall_conversion:eligible?counts[i]/eligible:null,
      step_conversion:i&&counts[i-1]?counts[i]/counts[i-1]:null,
      not_yet_progressed:i?counts[i-1]-counts[i]:null,
      transition_median_seconds:median(durations[i]),transition_sample_size:durations[i].length})),
  };
}
