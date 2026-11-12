import {TemplateEditor} from "../../editor";
export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<{id:string}>}){const {id}=await params;return <main className="staff-orders staff-contracts"><p className="admin-eyebrow">Sales / <a href="/admin/contracts">Contracts</a> / <strong>Edit template</strong></p><TemplateEditor templateId={id}/></main>;}
