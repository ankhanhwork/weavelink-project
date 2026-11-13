import {ContractsBoard} from "./contracts";
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<{tab?:string}>}){const {tab}=await searchParams;return <main className="staff-orders staff-contracts"><p className="admin-eyebrow">Sales / <strong>Contracts</strong></p><ContractsBoard initialTab={tab==="contracts"?"contracts":"templates"}/></main>;}
