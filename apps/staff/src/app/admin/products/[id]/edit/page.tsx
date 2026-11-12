import {ProductEditor} from "../../product-editor";
export const metadata = { title: "WeaveLink | Staff - Edit product" };
export default async function EditProduct({params}:{params:Promise<{id:string}>}){return <ProductEditor id={(await params).id}/>;}
