import {vnUnits} from "./vn-units.ts";

export const provinces=Object.keys(vnUnits);
export const wardsOf=(province:string):string[]=>Object.hasOwn(vnUnits,province)?vnUnits[province]:[];

const plain=(s:string)=>s.normalize("NFD").replace(/\p{M}/gu,"").replace(/đ/gi,"d").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
// "TP. Hồ Chí Minh", "Thành phố Hồ Chí Minh" and "ho chi minh" are the same place.
const bare=(s:string)=>plain(s).replace(/^(thanh pho|tp|tinh|phuong|xa|dac khu|p|x) /,"");
const initials=(s:string)=>bare(s).split(" ").map(w=>w[0]).join("");

/** Options matching typed text without accents, best matches first; "hcm" finds Hồ Chí Minh. */
export function searchUnits(options:string[],text:string):string[]{
 const q=plain(text),b=bare(text);if(!q)return options;
 const rank=(o:string)=>bare(o).startsWith(b)?0:initials(o)===b?1:bare(o).includes(b)||plain(o).includes(q)?2:3;
 return options.map(o=>({o,r:rank(o)})).filter(x=>x.r<3).sort((x,y)=>x.r-y.r).map(x=>x.o);
}
/** The one option a typed or previously stored name means, or undefined when none or several fit. */
export function findUnit(options:string[],text:string):string|undefined{
 const q=plain(text),b=bare(text);if(!q)return undefined;
 const exact=options.find(o=>plain(o)===q);if(exact)return exact;
 const hits=options.filter(o=>bare(o)===b||bare(o)===q||(b.length>2&&initials(o)===b));
 return hits.length===1?hits[0]:undefined;
}
/** Splits a stored "street, ward, province" text; parts that match no listed unit stay in the street for the customer to check. */
export function splitAddress(text:string):{province:string;ward:string;address_line:string}{
 const rest=text.split(",").map(x=>x.trim()).filter(Boolean),last=()=>rest[rest.length-1]??"";
 const province=findUnit(provinces,last())??"";if(province)rest.pop();
 const ward=findUnit(wardsOf(province),last())??"";if(ward)rest.pop();
 return {province,ward,address_line:rest.join(", ")};
}
