import {DesignWorkspace} from "../workspace";
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<{lead?:string;request_id?:string;return?:string}>}){const p=await searchParams;return <main><DesignWorkspace initial={{lead_id:p.lead,request_id:p.request_id,return:p.return}}/></main>;}
