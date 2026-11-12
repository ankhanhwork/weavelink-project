import {ProductEditor} from "../../product-editor";
export const metadata = { title: "WeaveLink | Staff - Design rules" };
export default async function DesignRules({params}:{params:Promise<{id:string}>}){return <ProductEditor id={(await params).id} rules/>;}
