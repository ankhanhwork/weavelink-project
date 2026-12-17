export type Reorder="Available"|"Resave"|"ContactDony"|"Discontinued"|null;
type Order={design_id:string;product_id:string;reorder:Reorder};
const reasons={Resave:"The product changed after this design was saved. Open the design and save it again to order.",ContactDony:"The product changed after Dony delivered this design. Contact Dony for an updated version.",Discontinued:"Dony no longer sells this product, so this design can't be ordered again."};
/** Reorder action of a finished order, or the reason there is none. The server decides the state with the order form's own rules. */
export function ReorderAction({order:o,compact=false}:{order:Order;compact?:boolean}){
 if(!o.reorder)return null;
 const style=compact?"orders-action":"order-outline",reason=o.reorder==="Available"?undefined:reasons[o.reorder];
 const action=o.reorder==="Available"?<a className={style} href={`/orders/new?design_id=${o.design_id}`}>{compact?"Order again":"Order this design again"}</a>
  :o.reorder==="Resave"?<a className={style} title={reason} href={`/designs/new?product_id=${o.product_id}&design_id=${o.design_id}&return_to=%2Forders`}>Re-save design</a>
  :o.reorder==="ContactDony"?<a className={style} title={reason} href="/contact">Contact Dony</a>
  :compact?<small className="orders-note" title={reason}>No longer sold</small>:null;
 return compact?action:<>{reason&&<p>{reason}</p>}{action}</>;
}
