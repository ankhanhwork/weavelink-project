import {ProductEditor} from "../../product-editor";
export default async function DesignRules({params}:{params:Promise<{id:string}>}){return <ProductEditor id={(await params).id} rules/>;}
