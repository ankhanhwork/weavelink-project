import {TemplateEditor} from "../../../../admin/contracts/templates/editor";
export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<{id:string}>}){const {id}=await params;return <main className="staff-orders staff-contracts"><p className="admin-eyebrow">Sales / <a href="/consultant/contracts">Contracts</a> / <strong>Template</strong></p><TemplateEditor sales templateId={id}/></main>;}
