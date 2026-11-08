import {DesignWorkspace} from "../workspace";
export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<{design_id:string}>}){return <main><DesignWorkspace initial={{design_id:(await params).design_id}}/></main>;}
