import {StaffOrderDetail} from "./detail";
export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<{id:string}>}){const{id}=await params;return <main className="staff-orders"><p className="admin-eyebrow"><a href="/admin/orders">Commercial / Orders</a> / <strong>Order detail</strong></p><StaffOrderDetail id={id}/></main>;}
