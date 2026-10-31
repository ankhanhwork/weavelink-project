import {notificationOpen} from "@weavelink/auth/notifications";
export const runtime="nodejs";
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){return notificationOpen(request,(await params).id,"Customer");}
