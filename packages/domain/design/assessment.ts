import {DesignError,object} from "./model.ts";

// The CRM writer must resolve classification/assignment and lock the request first.
export function assessmentInput(value:unknown){
  const b=object(value,["action","complexity","rationale","fee_vnd","rejection_reason","expected_version"]);
  if(!Number.isSafeInteger(b.expected_version)||Number(b.expected_version)<1)throw new DesignError(422,"INVALID_VERSION","Supply the current request version.");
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
  return {action:"assess" as const,complexity:b.complexity as "Simple"|"Complex",rationale:b.rationale.trim(),fee_vnd:b.fee_vnd as number,expected_version:b.expected_version as number};
}
