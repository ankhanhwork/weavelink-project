import {analyticsExportStatus} from '../../../../../../lib/analytics-export.ts';
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){return analyticsExportStatus(request,(await params).id);}
