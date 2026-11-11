import {chooseProductionTerms} from "../../../../../../lib/orders";
export const runtime="nodejs";
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){return chooseProductionTerms(request,(await params).id);}
