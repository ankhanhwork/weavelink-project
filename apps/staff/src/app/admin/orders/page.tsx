import {StaffOrderList} from "./orders";
export const dynamic="force-dynamic";
export default function Page(){return <main className="staff-orders"><p className="admin-eyebrow">Commercial / <strong>Orders</strong></p><h1>Order lifecycle</h1><p>Sales Admin actions are available only at their recorded lifecycle gate.</p><StaffOrderList/></main>;}
