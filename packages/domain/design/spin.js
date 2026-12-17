// 360° mockup geometry (appearance only). The torso is an elliptical cylinder: its width comes from the front frame,
// its depth from the side frame (90°), and its centre from each frame. The print is cut into vertical strips about one
// screen pixel wide; each strip lands on whole pixels where that part of the chest (or back) is after the turn, so strips
// never overlap or leave gaps (overlaps showed as stripes on semi-transparent artwork), and strips facing away are dropped.
// Print scale and top tuned so a print looks the same size and height on the shirt as in Design and Mockups
// (owner check 2026-11-26): 425 mm across the front frame's torso, print area top 116 mm below the collar.
const CHEST_MM=425,PRINT_TOP_MM=116; // print area top below the collar, as on the calibrated product photos
/** @param {{angle:number,side:'front'|'back',placement:{x:number,y:number,w:number,h:number},area:{w:number,h:number},frame:{top:number,bot:number,cx:number,torso:number},front:{top:number,bot:number,cx:number,torso:number},profile?:{torso:number},chestMm?:number,box?:number,printTopMm?:number}} o */
export function spinLogoStrips({angle,side,placement,area,frame,front,profile,chestMm=CHEST_MM,box=0,printTopMm=PRINT_TOP_MM}){
  // chestMm: a set's own front width (frames.json chest_mm) when its garment is wider than the tee the default was tuned on.
  const px=front.torso/chestMm,A=front.torso/2,B=(profile?.torso??front.torso*.7)/2; // pixels per mm; half width and half depth
  const turn=(angle+(side==='back'?180:0))*Math.PI/180;       // 0 when this side faces the camera
  // Fit the ellipse to this frame's measured torso width so the print never sits outside the shirt's outline.
  // A shirt front is flatter than an ellipse: a smaller depth keeps a chest print on the front panel longer.
  const d=B*.8,fit=frame.torso/2/Math.hypot(A*Math.cos(turn),d*Math.sin(turn)),a=A*fit,b=d*fit;
  const top=frame.top+(printTopMm+placement.y)*px;  // printTopMm: a set's own (frames.json print_top_mm), e.g. below a hood
  const out=[],STRIPS=Math.max(48,Math.ceil(placement.w*px*1.5));
  if(box)return boxStrips({turn,placement,area,frame,px,A,d,box,top,STRIPS,out});
  for(let i=0;i<STRIPS;i++){
    const s0=i/STRIPS,s1=(i+1)/STRIPS;
    // mm from the centre line of the garment, as seen when this side faces the camera
    const ua=placement.x+placement.w*s0-area.w/2,ub=placement.x+placement.w*s1-area.w/2;
    // a point on the ellipse (sin φ·A across, cos φ·B toward the camera), turned by the frame angle
    const at=u=>{const p=u*px/A;return frame.cx+a*Math.sin(p)*Math.cos(turn)+b*Math.cos(p)*Math.sin(turn);};
    const pm=(ua+ub)/2*px/A,facing=(Math.cos(pm)/d*Math.cos(turn)-Math.sin(pm)/A*Math.sin(turn))*d;if(facing<=.05)continue;
    const xa=Math.round(at(ua)),xb=Math.round(at(ub));if(xa===xb)continue;
    out.push({sx:s0,sw:s1-s0,dx:Math.min(xa,xb),dw:Math.abs(xb-xa),dy:top,dh:placement.h*px,alpha:Math.min(1,facing*3)});
  }
  return out;
}
// Wide garments (frames.json box, e.g. the uniform jacket, owner check 2026-12-03): a circle-like section squeezed a
// chest print sitting toward the side as if seen edge-on. A superellipse |x/A|^n+|z/d|^n=1 keeps the front panel flat and
// only rounds the sides; the print is laid along the section's arc length.
function boxStrips({turn,placement,area,frame,px,A,d,box,top,STRIPS,out}){
  const N=1440,e=2/box,pw=(v)=>Math.sign(v)*Math.abs(v)**e,X=[],Z=[],L=[0];
  for(let k=0;k<=N;k++){const t=Math.PI*(2*k/N-1);X.push(A*pw(Math.sin(t)));Z.push(d*pw(Math.cos(t)));}
  for(let k=1;k<=N;k++)L.push(L[k-1]+Math.hypot(X[k]-X[k-1],Z[k]-Z[k-1]));
  const c=Math.cos(turn),s=Math.sin(turn),mid=L[N/2],fit=frame.torso/2/Math.max(...X.map((x,k)=>Math.abs(x*c+Z[k]*s)));
  const at=u=>{const want=mid+u*px;let k=1;while(k<N&&L[k]<want)k++;const f=Math.min(1,Math.max(0,(want-L[k-1])/((L[k]-L[k-1])||1)));
    const x=X[k-1]+f*(X[k]-X[k-1]),z=Z[k-1]+f*(Z[k]-Z[k-1]),tx=X[k]-X[k-1],tz=Z[k]-Z[k-1],n=Math.hypot(tx,tz)||1;
    return {x:frame.cx+fit*(x*c+z*s),facing:(-tz*-s+tx*c)/n};};
  for(let i=0;i<STRIPS;i++){
    const s0=i/STRIPS,s1=(i+1)/STRIPS,ua=placement.x+placement.w*s0-area.w/2,ub=placement.x+placement.w*s1-area.w/2;
    const facing=at((ua+ub)/2).facing;if(facing<=.05)continue;
    const xa=Math.round(at(ua).x),xb=Math.round(at(ub).x);if(xa===xb)continue;
    out.push({sx:s0,sw:s1-s0,dx:Math.min(xa,xb),dw:Math.abs(xb-xa),dy:top,dh:placement.h*px,alpha:Math.min(1,facing*3)});
  }
  return out;
}
// Garments with a carved section (section.json, owner request 2026-12-17): the body's real cross-section per photo row,
// carved from all 72 outlines with the turntable camera's perspective (camera_distance, in photo pixels). The print is
// laid along that section's arc from the front (or back) centre and projected with the same camera, so it stays on the
// cloth at every angle; the cylinder above ran wide of the shirt at oblique angles.
/** @param {{angle:number,side:'front'|'back',placement:{x:number,y:number,w:number,h:number},area:{w:number,h:number},frame:{top:number},front:{top:number,torso:number},chestMm?:number,printTopMm?:number,section:{camera_distance:number,axis:number,angles:number,radii:ArrayLike<number>}}} o */
export function sectionStrips({angle,side,placement,area,frame,front,chestMm=CHEST_MM,printTopMm=PRINT_TOP_MM,section}){
  const px=front.torso/chestMm,top=frame.top+(printTopMm+placement.y)*px,D=section.camera_distance,M=section.angles;
  const rows=section.radii.length/M,y=Math.max(0,Math.min(rows-1,Math.round(front.top+(printTopMm+placement.y+placement.h/2)*px)));
  // arc table from the side's centre half a turn either way (front centre = angle 0 = +z)
  const start=side==='back'?M/2:0,X=[],Z=[],L=[0];
  for(let j=0;j<=M;j++){const i=(start+j)%M,f=-Math.PI+2*Math.PI*i/M,r=section.radii[y*M+i]/4;X.push(r*Math.sin(f));Z.push(r*Math.cos(f));if(j)L.push(L[j-1]+Math.hypot(X[j]-X[j-1],Z[j]-Z[j-1]));}
  if(!L[M])return [];
  const t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t),mid=L[M/2];
  const at=u=>{const want=mid+u*px;let k=1;while(k<M&&L[k]<want)k++;const f=Math.min(1,Math.max(0,(want-L[k-1])/((L[k]-L[k-1])||1)));
    const x=X[k-1]+f*(X[k]-X[k-1]),z=Z[k-1]+f*(Z[k]-Z[k-1]),tx=X[k]-X[k-1],tz=Z[k]-Z[k-1],w=-x*s+z*c,cx=-s*D-x,cz=c*D-z;
    return {x:section.axis+(x*c+z*s)*D/(D-w),facing:(-tz*cx+tx*cz)/((Math.hypot(tx,tz)*Math.hypot(cx,cz))||1)};};
  const out=[],STRIPS=Math.max(48,Math.ceil(placement.w*px*1.5));
  for(let i=0;i<STRIPS;i++){
    const s0=i/STRIPS,s1=(i+1)/STRIPS,ua=placement.x+placement.w*s0-area.w/2,ub=placement.x+placement.w*s1-area.w/2;
    const facing=at((ua+ub)/2).facing;if(facing<=.08)continue;
    const xa=Math.round(at(ua).x),xb=Math.round(at(ub).x);if(xa===xb)continue;
    out.push({sx:s0,sw:s1-s0,dx:Math.min(xa,xb),dw:Math.abs(xb-xa),dy:top,dh:placement.h*px,alpha:Math.min(1,facing*3)});
  }
  return out;
}
