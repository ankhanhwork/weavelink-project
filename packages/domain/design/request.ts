import {DesignError,object,uuid} from "./model.ts";

export const requestStates:readonly string[]=["Submitted","UnderReview","FeeProposed","Approved","Assigned","InProgress","Delivered","Cancelled","Rejected"];

export function requestInput(value:unknown,today:string){
  const b=object(value,["product_id","requirements","attachment_ids","requested_deadline","upload_tickets"]);
  if(typeof b.product_id!=="string"||!uuid.test(b.product_id))throw new DesignError(422,"INVALID_PRODUCT","Choose a Published product.");
  if(typeof b.requirements!=="string"||[...b.requirements.trim()].length<20||[...b.requirements.trim()].length>5000)throw new DesignError(422,"INVALID_REQUIREMENTS","Requirements must contain 20–5000 characters.",{requirements:"Use 20–5000 trimmed characters."});
  const ids=b.attachment_ids??[];
  if(!Array.isArray(ids)||ids.length>5||ids.some(id=>typeof id!=="string"||!uuid.test(id))||new Set(ids).size!==ids.length)throw new DesignError(422,"INVALID_ATTACHMENTS","Choose up to five distinct private image references.");
  const deadline=b.requested_deadline??null;
  if(deadline!==null){
    const time=typeof deadline==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(deadline)?Date.parse(deadline+"T00:00:00Z"):NaN;
    if(!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==deadline||time<Date.parse(today+"T00:00:00Z")+3*86400000)throw new DesignError(422,"INVALID_DEADLINE","Choose a valid date at least three calendar days ahead.",{requested_deadline:"At least three calendar days ahead; not guaranteed."});
  }
  const tickets=b.upload_tickets??[];
  if(!Array.isArray(tickets)||tickets.length>5)throw new DesignError(422,"INVALID_ATTACHMENTS","Submit at most five reference uploads.");
  return {product_id:b.product_id,requirements:b.requirements.trim(),attachment_ids:ids as string[],requested_deadline:deadline as string|null,upload_tickets:tickets};
}
export function canCancelRequest(state:string,assignee:string|null){return assignee===null&&["Submitted","UnderReview","FeeProposed","Approved"].includes(state);}
