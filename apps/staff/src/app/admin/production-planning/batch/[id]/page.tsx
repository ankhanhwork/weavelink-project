import {BatchDetail} from "../../detail";

export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<{id:string}>}){return <BatchDetail id={(await params).id}/>;}
