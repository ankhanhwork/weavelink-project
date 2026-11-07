import {DesignWorkspace} from "./workspace";
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<{lead_id?:string;request_id?:string;design_id?:string}>}){return <main><DesignWorkspace initial={await searchParams}/></main>;}
