// Simple 3D rig for a 360° turntable set (polo pilot, owner request 2026-12-21): each sleeve is a tapered tube and the
// collar a tilted band, fitted by eye to the photos (rig.json beside section.json). Units are photo pixels around the
// turntable axis: x right and z toward the camera at 0°, y down. The camera is orthographic, as in section.json.
// Used to hide chest prints behind a sleeve that turns in front of them (they looked like they floated on the sleeve),
// to lay prints on a sleeve, and to recolour the collar and cuffs. Appearance only.
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n);};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
/** Screen position (x relative to the axis) and depth toward the camera of a body point at a turn angle in degrees. */
export function project(p,angle){const t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);return {x:p[0]*c+p[2]*s,y:p[1],w:-p[0]*s+p[2]*c};}
const facing=(n,angle)=>{const t=angle*Math.PI/180;return -n[0]*Math.sin(t)+n[2]*Math.cos(t);};
/** side 'right' is the wearer's right sleeve (image left at 0°). */
export function sleeveTube(rig,side){
  const g=side==='right'?-1:1,s=rig.sleeve,S=[s.shoulder[0]*g,s.shoulder[1],s.shoulder[2]],C=[s.cuff[0]*g,s.cuff[1],s.cuff[2]];
  const a=unit(sub(C,S)),out=[g,0,0],e1=unit(sub(out,a.map(v=>v*dot(out,a))));let e2=cross(a,e1);if(e2[2]<0)e2=e2.map(v=>-v);
  return {S,C,a,e1,e2,r0:s.r0,r1:s.r1,length:Math.hypot(...sub(C,S)),g};
}
export function tubePoint(tube,t,phi){const r=tube.r0+(tube.r1-tube.r0)*t,c=Math.cos(phi),s=Math.sin(phi);
  return {p:[0,1,2].map(i=>tube.S[i]+(tube.C[i]-tube.S[i])*t+r*(c*tube.e1[i]+s*tube.e2[i])),n:[0,1,2].map(i=>c*tube.e1[i]+s*tube.e2[i])};}
/** Depth of the body's nearest surface under a screen point, from the carved section (-Infinity when off the body). */
export function torsoDepth(section,row,angle,sx){
  if(!section)return -Infinity;const M=section.angles,rows=section.radii.length/M,y=Math.max(0,Math.min(rows-1,Math.round(row)));
  const t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);let best=-Infinity,pa=0,wa=0;
  for(let i=0;i<=M;i++){const k=i%M,f=-Math.PI+2*Math.PI*k/M,r=section.radii[y*M+k]/4,x=r*Math.sin(f),z=r*Math.cos(f),p=x*c+z*s,w=-x*s+z*c;
    if(i&&(pa-sx)*(p-sx)<=0&&pa!==p)best=Math.max(best,wa+(w-wa)*(sx-pa)/(p-pa));pa=p;wa=w;}
  return best;
}
/** Visible quads of a sleeve between t0 and t1 (0 shoulder, 1 cuff) at a frame: screen points with the axis added. */
export function sleeveQuads(rig,side,angle,{axis,dy=0,section,t0=0,t1=1,nt=14,nphi=40}){
  const tube=sleeveTube(rig,side),out=[];
  for(let i=0;i<nt;i++)for(let k=0;k<nphi;k++){
    const ta=t0+(t1-t0)*i/nt,tb=t0+(t1-t0)*(i+1)/nt,pa=2*Math.PI*k/nphi,pb=2*Math.PI*(k+1)/nphi;
    const mid=tubePoint(tube,(ta+tb)/2,(pa+pb)/2);if(facing(mid.n,angle)<=0)continue;
    const m=project(mid.p,angle);if(m.w<=torsoDepth(section,m.y,angle,m.x))continue;
    out.push([[ta,pa],[tb,pa],[tb,pb],[ta,pb]].map(([t,ph])=>{const q=project(tubePoint(tube,t,ph).p,angle);return [axis+q.x,q.y+dy];}));
  }
  return out;
}
/** The collar band as screen quads: the outside facing the camera, and the inside where it shows above it (the back
 * of the collar seen through the neck opening). The front opening between the collar points is left out. */
export function collarQuads(rig,angle,{axis,dy=0,n=48}){
  const c=rig.collar,ring=(r,phi)=>[r.ax*Math.sin(phi),r.y_back+(r.y_front-r.y_back)*((1+Math.cos(phi))/2)**(c.curve??1),c.cz+r.az*Math.cos(phi)];
  const front=[],topF=[],topB=[];
  for(let k=0;k<n;k++){const pa=-Math.PI+2*Math.PI*k/n,pb=-Math.PI+2*Math.PI*(k+1)/n,pm=(pa+pb)/2,faces=facing([Math.sin(pm),0,Math.cos(pm)],angle)>0;
    const t=project(ring(c.top,pa),angle);(faces?topF:topB).push([axis+t.x,t.y+dy]);
    if(!faces||Math.abs(pm)<(c.gap??0.2))continue;
    front.push([ring(c.bottom,pa),ring(c.bottom,pb),ring(c.top,pb),ring(c.top,pa)].map(p=>project(p,angle)).map(p=>[axis+p.x,p.y+dy]));}
  // The inside: between the far top edge and the near one (the back of the collar seen through the neck opening).
  const inside=[...topB.sort((p,q)=>p[0]-q[0]),...topF.sort((p,q)=>q[0]-p[0])];
  return inside.length>2?[...front,inside]:front;
}
/** Where a point of a sleeve print lands: u mm across (right as seen from outside), v mm down from the print area top. */
export function sleevePrintPoint(rig,side,u,v,pxPerMm,angle){
  const tube=sleeveTube(rig,side),t=Math.min(1,Math.max(0,((rig.sleeve.print_top_mm??25)+v)*pxPerMm/tube.length)),r=tube.r0+(tube.r1-tube.r0)*t;
  const {p,n}=tubePoint(tube,t,(side==="right"?1:-1)*u*pxPerMm/r);const q=project(p,angle);return {x:q.x,y:q.y,w:q.w,facing:facing(n,angle)};
}
