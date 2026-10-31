import {gallery,saveDesign} from "../../../lib/design-server";
import {listRequests} from "../../../lib/design-requests";
export const runtime="nodejs";
export function GET(request:Request){return new URL(request.url).searchParams.get("tab")==="requested"?listRequests(request):gallery(request);}
export const POST=saveDesign;
