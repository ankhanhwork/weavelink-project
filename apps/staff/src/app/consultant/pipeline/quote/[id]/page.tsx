import {QuotePage} from "../../../../admin/pipeline/quote-cards";

export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<{id:string}>}){
  return <QuotePage id={(await params).id} salesView={true}/>;
}
