import {cookies} from "next/headers";
import {notFound,redirect} from "next/navigation";
import {readSessionToken} from "@weavelink/auth/security";
import {uuid} from "../../../../../../../packages/domain/design/model";
import {OrderPayment} from "./payment";
export const dynamic="force-dynamic";
export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{purpose?:string}>}){const{id}=await params,{purpose}=await searchParams;if(!uuid.test(id)||!(purpose==="DEPOSIT"||purpose==="BALANCE"||purpose==="SERVICE_FEE"))notFound();if(!readSessionToken((await cookies()).toString(),"Customer"))redirect(`/login?return_to=${encodeURIComponent(`/orders/${id}/payment?purpose=${purpose}`)}`);return <OrderPayment id={id} purpose={purpose}/>;}
