import {SalesCasePage} from "../../cases";

export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<{id:string}>}){
  return <SalesCasePage id={(await params).id} salesView={false}/>;
}
