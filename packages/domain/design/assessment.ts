import {DesignError,object} from "./model.ts";

// The CRM writer must resolve classification/assignment and lock the request first.
export function assessmentInput(value:unknown){
  const b=object(value,["action","complexity","rationale","fee_vnd","rejection_reason","expected_version","committed_due_at"]);
  if(!Number.isSafeInteger(b.expected_version)||Number(b.expected_version)<1)throw new DesignError(422,"INVALID_VERSION","Supply the current request version.");
  if(b.action==="set_due"){
    if([b.complexity,b.rationale,b.fee_vnd,b.rejection_reason].some(v=>v!==undefined))throw new DesignError(422,"INVALID_DUE","Setting a committed due date changes nothing else.");
    return {action:"set_due" as const,committed_due_at:dueInput(b.committed_due_at),expected_version:b.expected_version as number};
  }
  const committed_due_at=b.committed_due_at===undefined?undefined:b.action==="assess"&&b.complexity==="Simple"?dueInput(b.committed_due_at):(()=>{throw new DesignError(422,"INVALID_DUE","Only a Simple assessment can carry a committed due date.");})();
  if(b.action==="review"){
    if([b.complexity,b.rationale,b.fee_vnd,b.rejection_reason].some(v=>v!==undefined))throw new DesignError(422,"INVALID_ASSESSMENT","Review does not assess a fee or complexity.");
    return {action:"review" as const,expected_version:b.expected_version as number};
  }
  if(b.action==="reject"){
    if([b.complexity,b.rationale,b.fee_vnd].some(v=>v!==undefined)||typeof b.rejection_reason!=="string"||![...b.rejection_reason.trim()].length||[...b.rejection_reason.trim()].length>500)throw new DesignError(422,"INVALID_REJECTION","Supply a rejection reason of 1–500 characters.");
    return {action:"reject" as const,rejection_reason:b.rejection_reason.trim(),expected_version:b.expected_version as number};
  }
  if(b.action!=="assess"||!["Simple","Complex"].includes(String(b.complexity))||b.rejection_reason!==undefined||typeof b.rationale!=="string"||![...b.rationale.trim()].length||[...b.rationale.trim()].length>500)throw new DesignError(422,"INVALID_ASSESSMENT","Choose Simple/Complex and give a rationale of 1–500 characters.");
  if(!Number.isSafeInteger(b.fee_vnd)||(b.complexity==="Simple"?b.fee_vnd!==0:Number(b.fee_vnd)<1||Number(b.fee_vnd)>9999999999))throw new DesignError(422,"INVALID_FEE","Simple costs 0 VND; Complex requires an integer amount from 1 to 9999999999 VND.");
  return {action:"assess" as const,complexity:b.complexity as "Simple"|"Complex",rationale:b.rationale.trim(),fee_vnd:b.fee_vnd as number,expected_version:b.expected_version as number,...(committed_due_at?{committed_due_at}:{})};
}

/** S27 §3.11: committed_due_at is an absolute date-time with an explicit offset, later than now. */
export function dueInput(value:unknown,now:Date=new Date()){
  const t=typeof value==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(value)?new Date(value):null;
  if(!t||Number.isNaN(t.getTime())||t.getTime()<=now.getTime())throw new DesignError(422,"INVALID_DUE","Choose a committed due date and time later than now.");
  return t.toISOString();
}

const allowedFrom={review:["Submitted"],assess:["Submitted","UnderReview","FeeProposed"],reject:["Submitted","UnderReview"],set_due:["Assigned","InProgress"]} as const;
/** S27 §3.11 / MFG-05: Start review Submitted→UnderReview; assess or reject only from UnderReview (a fee not yet accepted may be assessed again, owner decision 2026-12-19); an Unclassified lead
 *  is classified by Sales Admin before any assessment step; a committed due date is set once the request is assigned
 *  (staff plan 1.4; Approved without a lead owner waits for Assign). Returns the blocking error code, or null when allowed. */
export function assessmentBlocked(state:string,action:keyof typeof allowedFrom,leadClassified:boolean){
  if(!leadClassified)return "LEAD_UNCLASSIFIED" as const;
  return (allowedFrom[action] as readonly string[]).includes(state)?null:"REQUEST_CONFLICT" as const;
}
