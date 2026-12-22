import {confirmDialog} from "../../../../../../packages/auth/src/confirm-dialog";
import {useCallback,useEffect,useState} from "react";
import type {Batch,Value} from "./shared";

/** The batch list and the three Sales Admin actions, shared by the board and the batch page. */
export function useBatches(){
 const[rows,setRows]=useState<Batch[]|null>(null),[value,setValue]=useState<Value|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState("");
 const load=useCallback(async()=>{try{const r=await fetch("/api/admin/batches",{cache:"no-store"}),b=await r.json();if(!r.ok)throw Error(b.error?.message??"Could not load batches.");setRows(b.batches);setValue(b.value);setError("");}catch(e){setError(e instanceof Error?e.message:"Could not load batches.");}},[]);
 useEffect(()=>{void load();},[load]);
 async function act(id:string,action:"confirm"|"extend"|"cancel"|"add-order"|"remove-order",orderId?:string){
  if(action==="cancel"&&!await confirmDialog("Cancel this batch? Customers will be asked to order alone or cancel."))return;
  setBusy(id+action);try{const r=await fetch(`/api/admin/batches/${id}`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action,order_id:orderId})}),b=await r.json();if(!r.ok)throw Error(b.error?.message??"Action failed.");await load();setError("");}catch(e){setError(e instanceof Error?e.message:"Action failed.");}finally{setBusy("");}
 }
 return {rows,value,error,busy,load,act};
}
