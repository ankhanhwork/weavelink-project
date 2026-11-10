// Development scheduler. Production calls the protected route from its scheduler.
import {randomBytes} from 'node:crypto';
import {maintainAnalytics} from '../apps/staff/src/lib/analytics-maintenance.ts';
process.loadEnvFile(new URL('../.env',import.meta.url));
process.env.ANALYTICS_WORKER_SECRET??=randomBytes(32).toString('hex');
let busy=false;
async function tick(){
 if(busy)return;busy=true;
 try{
  const result=await maintainAnalytics(new Request('http://localhost/api/internal/analytics-maintenance',{method:'POST',headers:{authorization:`Bearer ${process.env.ANALYTICS_WORKER_SECRET}`}}));
  console.log(JSON.stringify({time:new Date().toISOString(),status:result.status,...await result.json()}));
 }finally{busy=false;}
}
await tick();
if(!process.argv.includes('--once'))setInterval(()=>void tick().catch(()=>console.error('Maintenance failed; retry on next interval.')),60000);
