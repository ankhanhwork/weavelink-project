import {DesignWorkspace} from "../workspace";
export const dynamic="force-dynamic";
export default async function Page({params,searchParams}:{params:Promise<{design_id:string}>;searchParams:Promise<{return?:string}>}){return <main><DesignWorkspace initial={{design_id:(await params).design_id,return:(await searchParams).return}}/></main>;}
