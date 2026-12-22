import {ProductView} from "./product-view";
export const metadata = { title: "WeaveLink | Staff - Product" };
export default async function Page({params}:{params:Promise<{id:string}>}){return <ProductView id={(await params).id}/>;}
