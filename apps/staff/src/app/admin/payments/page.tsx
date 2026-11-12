import {PaymentsList} from "./payments";
export const dynamic="force-dynamic";
const keys=["purpose","status","refund_status","date_from","date_to","q","sort","page","page_size"];
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){const p=await searchParams;const initial=Object.fromEntries(keys.flatMap(k=>typeof p[k]==="string"?[[k,(p[k] as string).slice(0,80)]]:[]));
 return <main className="staff-orders staff-contracts"><p className="admin-eyebrow">Sales / <strong>Payment transactions</strong></p><PaymentsList initial={initial}/></main>;}
