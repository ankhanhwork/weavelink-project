import {ContractDetail} from "./contract";
export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<{contractId:string}>}){const {contractId}=await params;return <main className="staff-orders staff-contracts"><p className="admin-eyebrow">Sales / <a href="/admin/contracts?tab=contracts">Contracts</a> / <strong>Contract details</strong></p><ContractDetail contractId={contractId}/></main>;}
