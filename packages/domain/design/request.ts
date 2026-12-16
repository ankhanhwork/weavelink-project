import {DesignError,object,uuid} from "./model.ts";

export const requestStates:readonly string[]=["Submitted","UnderReview","FeeProposed","Approved","Assigned","InProgress","Delivered","Cancelled","Rejected"];

export function requestInput(value:unknown,today:string){
  const b=object(value,["product_id","requirements","attachment_ids","requested_deadline","upload_tickets","buyer_type"]);
  // Owner decision 2026-12-16: the Customer declares who the garments are for; Sales Admin may reclassify the lead.
  // Owner decision 2026-12-17: Reseller Shop is retired; existing records keep their stored type.
  if(!["BusinessBuyer","Individual"].includes(b.buyer_type as string))throw new DesignError(422,"INVALID_BUYER_TYPE","Choose who the garments are for.",{buyer_type:"Choose company or individual."});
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
  return {buyer_type:b.buyer_type as string,product_id:b.product_id,requirements:b.requirements.trim(),attachment_ids:ids as string[],requested_deadline:deadline as string|null,upload_tickets:tickets};
}
export function canCancelRequest(state:string,assignee:string|null){return assignee===null&&["Submitted","UnderReview","FeeProposed","Approved"].includes(state);}

// S27 Design Consultation Summary: a committed due date is only expected once a request is eligible (Approved or
// active); "Missing" is never overdue, and only Assigned/InProgress requests can be Overdue (S27 §3.11, badge rule 1).
export function committedDueState(r:{state:string;committed_due_at:string|Date|null},now:Date=new Date()){
  if(["Delivered","Cancelled","Rejected"].includes(r.state))return "Closed" as const;
  if(!["Assigned","InProgress"].includes(r.state))return "NotYet" as const; // Approved without a lead owner is not eligible yet
  if(!r.committed_due_at)return "Missing" as const;
  return new Date(r.committed_due_at).getTime()<now.getTime()?"Overdue" as const:"Set" as const;
}
/** S27 filter "Design request awaiting assessment": Submitted or UnderReview. */
export const awaitingAssessment=(state:string)=>state==="Submitted"||state==="UnderReview";
