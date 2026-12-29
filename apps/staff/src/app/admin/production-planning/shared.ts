// Shared types and wording for the Production planning screens (spec MFG-10 S46).
export type Member={order_id:string;order_number:string;order_status:string;quantity:number;state:string;needed_by:string;batch_subtotal_vnd:number;alone_subtotal_vnd:number};
export type Batch={batch_id:string;sku:string;name:string;material:string|null;fabric_color:string;target:number;floor:number;maximum:number;status:string;closes_on:string;closed_on:string|null;signing_deadline:string|null;extended:boolean;
 reserved:number;ready:number;signed:number;earliest_needed_by:string|null;can_confirm:boolean;can_extend:boolean;can_cancel:boolean;missing_contracts:string[];members:Member[];
 value:{orders:number;revenue_vnd:number;customer_saving_vnd:number;avoided_setups:number;setup_saving_vnd:number;fabric_saving_vnd:number;coordination_cost_vnd:number;dony_saving_vnd:number};
 added:{order_id:string;order_number:string;order_status:string;quantity:number;due:string;run_delivery:string|null;fits:boolean;delays_batch:boolean}[];
 sew_together:{order_id:string;order_number:string;quantity:number;due:string;run_delivery:string;fits:boolean;delays_batch:boolean}[]};
export type Value={revenue_vnd:number;customer_saving_vnd:number;orders:number;avoided_setups:number;dony_saving_vnd:number;fabric_saving_vnd:number};
export type Act=(id:string,action:"confirm"|"extend"|"cancel"|"add-order"|"remove-order",orderId?:string)=>void;

export const LABEL:Record<string,string>={Open:"Open",Shortfall:"Below floor",Signing:"Signing",Confirmed:"Confirmed",Cancelled:"Cancelled",Completed:"Completed"};
export const live=(b:Batch)=>!["Cancelled","Completed"].includes(b.status);
export const attention=(b:Batch)=>b.status==="Shortfall"||b.can_confirm||!!b.missing_contracts.length;
export const tone=(b:Batch)=>attention(b)?"is-attention":b.status==="Confirmed"?"is-ok":live(b)?"is-open":"is-closed";
export const day=(d:string)=>new Date(`${d}T00:00:00`).toLocaleDateString("vi-VN");
export const daysFrom=(d:string)=>Math.round((new Date(`${d}T00:00:00`).getTime()-new Date(new Date().toDateString()).getTime())/86400000);
export const pct=(b:Batch)=>Math.min(100,Math.round(b.ready/b.target*100));
export const floorPct=(b:Batch)=>Math.round(b.floor/b.target*100);
export const money=(n:number)=>Math.abs(n)>=1e6?`${(n/1e6).toFixed(1).replace(/\.0$/,"")}M`:n.toLocaleString("vi-VN");

/** The one date that matters for the batch's current stage. */
export function when(b:Batch){
 if(b.status==="Open"){const n=daysFrom(b.closes_on);return n<0?"Closing date passed":n===0?"Closes today":n===1?"Closes tomorrow":`Closes in ${n} days`;}
 if(b.status==="Signing")return b.signing_deadline?`Sign by ${day(b.signing_deadline)}`:"Signing";
 if(b.status==="Shortfall")return `Closed ${day(b.closes_on)}`;
 return b.closed_on?`Closed ${day(b.closed_on)}`:day(b.closes_on);
}
/** One short line saying what to do, or nothing. */
export function advice(b:Batch){
 if(b.can_confirm)return `${b.signed} signed — at or above the floor of ${b.floor}.`;
 if(b.status==="Shortfall")return b.ready<b.floor?`${b.ready} of ${b.target} ready, below the floor of ${b.floor}.`:"Not enough orders, or a member's date no longer fits.";
 if(b.missing_contracts.length)return `Make the contract for ${b.missing_contracts.join(", ")}. The batch waits for it.`;
 if(b.status==="Signing")return `${b.signed} of ${b.ready} garments signed.`;
 if(b.status==="Open"&&b.reserved)return `${b.reserved} garments wait for a sample.`;
 return "";
}
