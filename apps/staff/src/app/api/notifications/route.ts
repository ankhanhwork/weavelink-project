import {notificationList,notificationMark} from "@weavelink/auth/notifications";
export const runtime="nodejs";
export function GET(request:Request){return notificationList(request,"Staff");}
export function POST(request:Request){return notificationMark(request,"Staff");}
