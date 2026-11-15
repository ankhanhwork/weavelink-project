import styles from './overview.module.css';
// Small dependency-free SVG charts for S47. Each chart has an accessible table equivalent on the page.
const compact=new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1});
// Counts (integer=true) never get fractional ticks such as 0.2 customers.
function ticks(min:number,max:number,integer=false){
 const raw=(max-min||1)/4,mag=10**Math.floor(Math.log10(raw)),nice=[1,2,2.5,5,10].map(m=>m*mag).find(s=>s>=raw)!,step=integer?Math.max(1,Math.ceil(nice)):nice;
 const out:number[]=[];for(let v=Math.floor(min/step)*step;v<=Math.ceil(max/step)*step+step/2;v+=step)out.push(v);
 return out;
}
const every=(n:number)=>Math.max(1,Math.ceil(n/6));
// T leaves headroom above the highest bar/point so value labels never touch the panel title.
const W=640,H=250,L=48,B=24,T=40;

// Stacked non-negative parts per point; a negative net amount is drawn below zero in red.
export function BarChart({points,colors,label}:{points:{label:string;parts:number[];neg:number}[];colors:string[];label:string}){
 const t=ticks(Math.min(0,...points.map(p=>p.neg)),Math.max(1,...points.map(p=>p.parts.reduce((a,b)=>a+b,0)))),lo=t[0],hi=t[t.length-1];
 const y=(v:number)=>T+(hi-v)/(hi-lo)*(H-T-B),slot=(W-L)/Math.max(1,points.length),bw=Math.max(2,slot*.62),k=every(points.length);
 return <svg className={styles.svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
  {t.map(v=><g key={v}><line x1={L} x2={W} y1={y(v)} y2={y(v)} stroke={v===0?'#9aa8bb':'#edf0f5'}/><text x={L-6} y={y(v)+4} textAnchor="end">{compact.format(v)}</text></g>)}
  {points.map((p,i)=>{const x=L+i*slot+(slot-bw)/2;let base=0;return <g key={p.label}>
   {p.parts.map((v,j)=>{const r=<rect key={j} x={x} y={y(base+v)} width={bw} height={Math.max(0,y(base)-y(base+v))} fill={colors[j]}/>;base+=v;return r;})}
   {p.neg<0&&<rect x={x} y={y(0)} width={bw} height={y(p.neg)-y(0)} fill="#ef8a93"/>}
   {i%k===0&&<text x={x+bw/2} y={H-6} textAnchor="middle">{p.label}</text>}
  </g>;})}
 </svg>;
}

// Two independently scaled series (left and right axes), e.g. orders and new customers.
export function LineChart({points,label,names}:{points:{label:string;a:number;b:number}[];label:string;names:[string,string]}){
 const R=W-40,ta=ticks(0,Math.max(1,...points.map(p=>p.a)),true),tb=ticks(0,Math.max(1,...points.map(p=>p.b)),true);
 const ya=(v:number)=>T+(1-v/ta[ta.length-1])*(H-T-B),yb=(v:number)=>T+(1-v/tb[tb.length-1])*(H-T-B);
 const slot=(R-L)/Math.max(1,points.length),x=(i:number)=>L+slot*(i+.5),k=every(points.length),labels=points.length<=12;
 return <svg className={styles.svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
  {ta.map(v=><g key={v}><line x1={L} x2={R} y1={ya(v)} y2={ya(v)} stroke="#edf0f5"/><text x={L-6} y={ya(v)+4} textAnchor="end">{compact.format(v)}</text></g>)}
  {tb.map(v=><text key={v} x={R+6} y={yb(v)+4}>{compact.format(v)}</text>)}
  <text x={10} y={H/2} transform={`rotate(-90 10 ${H/2})`} textAnchor="middle">{names[0]}</text>
  <text x={W-4} y={H/2} transform={`rotate(90 ${W-4} ${H/2})`} textAnchor="middle">{names[1]}</text>
  {([['a','#14336b',ya],['b','#f4b400',yb]] as const).map(([key,color,y])=><g key={key}>
   <polyline fill="none" stroke={color} strokeWidth="2" points={points.map((p,i)=>`${x(i)},${y(p[key])}`).join(' ')}/>
   {points.map((p,i)=><g key={i}><circle cx={x(i)} cy={y(p[key])} r="4" fill={color}/>{labels&&p[key]>0&&<text className={styles.pointLabel} x={x(i)} y={key==='a'?y(p[key])-10:y(p[key])+18} textAnchor="middle" style={{fill:color==='#f4b400'?'#9a6b00':color}}>{p[key]}</text>}</g>)}
  </g>)}
  {points.map((p,i)=>i%k===0&&<text key={p.label} x={x(i)} y={H-6} textAnchor="middle">{p.label}</text>)}
 </svg>;
}

export function Donut({parts,center,sub}:{parts:{value:number;color:string}[];center:string;sub:string}){
 const total=parts.reduce((a,p)=>a+p.value,0),c=2*Math.PI*62;let offset=0;
 return <svg viewBox="0 0 160 160" width="160" height="160" aria-hidden="true">
  <circle cx="80" cy="80" r="62" fill="none" stroke="#edf0f5" strokeWidth="22"/>
  {parts.map((p,i)=>{const len=total>0?p.value/total*c:0,el=<circle key={i} cx="80" cy="80" r="62" fill="none" stroke={p.color} strokeWidth="22" strokeDasharray={`${len} ${c-len}`} strokeDashoffset={-offset} transform="rotate(-90 80 80)"/>;offset+=len;return el;})}
  <text x="80" y="80" textAnchor="middle" fontSize="11" fontWeight="700" fill="#10234a">{center}</text>
  <text x="80" y="96" textAnchor="middle" fontSize="9" fill="#52627a">{sub}</text>
 </svg>;
}
