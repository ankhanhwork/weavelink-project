import {createAnalyticsExport} from '../../../../../lib/analytics-export.ts';
import {after} from 'next/server';
import {runAnalyticsExport} from '../../../../../lib/analytics-export-worker.ts';
export async function POST(request:Request){
 const response=await createAnalyticsExport(request);
 if(response.ok){const job=await response.clone().json();after(()=>runAnalyticsExport(job.export_id));}
 return response;
}
