import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import {readSessionToken} from "@weavelink/auth/security";
import {OrderList} from "./orders";
import "../account-lists.css";
export const dynamic="force-dynamic";
export default async function Page(){if(!readSessionToken((await cookies()).toString(),"Customer"))redirect("/login?return_to=%2Forders");return <OrderList/>;}
