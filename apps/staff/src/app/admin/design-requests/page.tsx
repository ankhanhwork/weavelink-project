import {RequestTriage} from "./request-triage";
import {CustomerCancelled} from "../../customer-cancelled";
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<{request_id?:string}>}){const{request_id}=await searchParams;return <main className="design-triage"><p>Design support / Admin triage</p><h1>Design requests</h1><p>Submitted requests require verified Customer linkage and classification in the Sales pipeline before assessment or assignment.</p>{request_id&&<CustomerCancelled requestId={request_id} canConfirm/>}<RequestTriage/></main>;}
