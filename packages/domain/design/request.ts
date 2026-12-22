import {DesignError,object,uuid} from "./model.ts";

export const requestStates:readonly string[]=["Submitted","UnderReview","FeeProposed","Approved","Assigned","InProgress","Delivered","Cancelled","Rejected"];

// My designs, Saved tab: what the Customer can do with a design. The stored Saved/Delivered status only says who made it.
export const savedStates={Ready:"Ready to order",Updated:"Product updated",Unavailable:"Not available to order"} as const;

// Owner decision 2026-12-19: the Customer says when Staff should call. Vietnam time.
export const contactTimes={Anytime:"Any time",Morning:"Morning (8:00–12:00)",Afternoon:"Afternoon (13:00–17:00)",Evening:"Evening (18:00–21:00)"} as const;
export type ContactTime=keyof typeof contactTimes;

export function requestInput(value:unknown,today:string){
  const b=object(value,["product_id","requirements","attachment_ids","requested_deadline","upload_tickets","buyer_type","estimated_quantity","contact_phone","contact_email","company_name","preferred_contact_time"]);
  // Owner decision 2026-12-16: the Customer declares who the garments are for; Sales Admin may reclassify the lead.
  // Owner decision 2026-12-17: Reseller Shop is retired; existing records keep their stored type.
  if(!["BusinessBuyer","Individual"].includes(b.buyer_type as string))throw new DesignError(422,"INVALID_BUYER_TYPE","Choose who the garments are for.",{buyer_type:"Choose company or individual."});
  if(typeof b.product_id!=="string"||!uuid.test(b.product_id))throw new DesignError(422,"INVALID_PRODUCT","Choose a Published product.");
  if(typeof b.requirements!=="string"||!b.requirements.trim()||[...b.requirements.trim()].length>5000)throw new DesignError(422,"INVALID_REQUIREMENTS","Describe your requirements (at most 5000 characters).",{requirements:"Required; at most 5000 characters."});
  const ids=b.attachment_ids??[];
  if(!Array.isArray(ids)||ids.length>5||ids.some(id=>typeof id!=="string"||!uuid.test(id))||new Set(ids).size!==ids.length)throw new DesignError(422,"INVALID_ATTACHMENTS","Choose up to five distinct private image references.");
  const deadline=b.requested_deadline??null;
  if(deadline!==null){
    const time=typeof deadline==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(deadline)?Date.parse(deadline+"T00:00:00Z"):NaN;
    if(!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==deadline||time<Date.parse(today+"T00:00:00Z")+3*86400000)throw new DesignError(422,"INVALID_DEADLINE","Choose a valid date at least three calendar days ahead.",{requested_deadline:"At least three calendar days ahead; not guaranteed."});
  }
  const tickets=b.upload_tickets??[];
  if(!Array.isArray(tickets)||tickets.length>5)throw new DesignError(422,"INVALID_ATTACHMENTS","Submit at most five reference uploads.");
  const quantity=b.estimated_quantity??null;
  if(quantity!==null&&(!Number.isSafeInteger(quantity)||Number(quantity)<1||Number(quantity)>100000))throw new DesignError(422,"INVALID_QUANTITY","Enter the expected quantity as a whole number.",{estimated_quantity:"Use a whole number from 1."});
  const phone=typeof b.contact_phone==="string"?b.contact_phone.replace(/[\s.-]/g,"")||null:b.contact_phone??null;
  // Owner decision 2026-12-19: Staff discuss the design by phone, so the number is required.
  if(typeof phone!=="string"||!/^\+?\d{8,15}$/.test(phone))throw new DesignError(422,"INVALID_PHONE","Enter a phone or Zalo number of 8–15 digits.",{contact_phone:"Use 8–15 digits, optionally starting with +."});
  // Owner decision 2026-12-21: Staff also write to the Customer, and the Sales Pipeline card shows this address.
  const email=typeof b.contact_email==="string"?b.contact_email.trim():"";
  if(!email||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new DesignError(422,"INVALID_EMAIL","Enter a valid email address.",{contact_email:"Enter an email such as name@company.com."});
  const time=b.preferred_contact_time??"Anytime";
  if(typeof time!=="string"||!Object.hasOwn(contactTimes,time))throw new DesignError(422,"INVALID_CONTACT_TIME","Choose when we should contact you.",{preferred_contact_time:"Choose one from the list."});
  const rawCompany=b.company_name??null;
  if(rawCompany!==null&&(typeof rawCompany!=="string"||rawCompany.trim().length>200))throw new DesignError(422,"INVALID_COMPANY","Use a company name of at most 200 characters.",{company_name:"At most 200 characters."});
  const company=b.buyer_type==="BusinessBuyer"&&typeof rawCompany==="string"?rawCompany.trim()||null:null;
  return {preferred_contact_time:time as ContactTime,estimated_quantity:quantity as number|null,contact_phone:phone as string,contact_email:email,company_name:company,buyer_type:b.buyer_type as string,product_id:b.product_id,requirements:b.requirements.trim(),attachment_ids:ids as string[],requested_deadline:deadline as string|null,upload_tickets:tickets};
}
type Declared={buyer_type:string;contact_phone:string|null;contact_email?:string|null;company_name:string|null};
/** S30 pre-fill for a design that came from a request: that request wins over the latest order. */
export function requestPrefill(lastType:string|null,last:Record<string,string>|null,declared:Declared){
  const out={...(last??{})};
  // Legal name, tax ID and billing address belong to one buyer; never carry them over to another type or company.
  if(lastType!==declared.buyer_type||(declared.company_name&&declared.company_name!==out.buyer_legal_name)){delete out.buyer_legal_name;delete out.buyer_tax_id;delete out.billing_address;delete out.signer_position;}
  if(declared.company_name)out.buyer_legal_name=declared.company_name;
  // The request gives the buyer's own number; the recipient follows it unless the last order had someone else receive the goods.
  if(declared.contact_phone){if(!out.contact_phone||out.phone===out.contact_phone)out.phone=declared.contact_phone;out.contact_phone=declared.contact_phone;}
  // Requests before 2026-12-21 have no email, so the last order's (or the account's) address stays.
  if(declared.contact_email)out.contact_email=declared.contact_email;
  return Object.keys(out).length?out:null;
}
// An accepted design fee ends free cancellation (owner decision 2026-12-22).
export function canCancelRequest(state:string,assignee:string|null,acceptedFee:number|null=null){return acceptedFee===null&&assignee===null&&["Submitted","UnderReview","FeeProposed","Approved"].includes(state);}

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
