import {PaymentDetail} from "./payment";
export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<{id:string}>}){const {id}=await params;return <main className="staff-orders staff-contracts"><p className="admin-eyebrow">Sales / <a href="/admin/payments">Payments</a> / <strong>{id.slice(0,8)}</strong></p><PaymentDetail id={id}/></main>;}
