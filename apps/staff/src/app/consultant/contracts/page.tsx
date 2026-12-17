import {ContractsBoard} from "../../admin/contracts/contracts";
export const dynamic="force-dynamic";
// Same screen as Sales Admin S43, read-only for assigned Sales (owner decision 2026-12-12).
export default async function Page({searchParams}:{searchParams:Promise<{tab?:string}>}){const {tab}=await searchParams;return <main className="staff-orders staff-contracts"><p className="admin-eyebrow">Sales / <strong>Contracts</strong></p><ContractsBoard sales initialTab={tab==="contracts"?"contracts":"templates"}/></main>;}
