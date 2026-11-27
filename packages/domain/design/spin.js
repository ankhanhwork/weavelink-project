// 360° mockup geometry (appearance only). The torso is an elliptical cylinder: its width comes from the front frame,
// its depth from the side frame (90°), and its centre from each frame. The print is cut into vertical strips about one
// screen pixel wide; each strip lands on whole pixels where that part of the chest (or back) is after the turn, so strips
// never overlap or leave gaps (overlaps showed as stripes on semi-transparent artwork), and strips facing away are dropped.
// Print scale and top tuned so a print looks the same size and height on the shirt as in Design and Mockups
// (owner check 2026-11-26): 425 mm across the front frame's torso, print area top 116 mm below the collar.
const CHEST_MM=425,PRINT_TOP_MM=116; // print area top below the collar, as on the calibrated product photos
/** @param {{angle:number,side:'front'|'back',placement:{x:number,y:number,w:number,h:number},area:{w:number,h:number},frame:{top:number,bot:number,cx:number,torso:number},front:{top:number,bot:number,cx:number,torso:number},profile?:{torso:number}}} o */
export function spinLogoStrips({angle,side,placement,area,frame,front,profile}){
  const px=front.torso/CHEST_MM,A=front.torso/2,B=(profile?.torso??front.torso*.7)/2; // pixels per mm; half width and half depth
  const turn=(angle+(side==='back'?180:0))*Math.PI/180;       // 0 when this side faces the camera
  // Fit the ellipse to this frame's measured torso width so the print never sits outside the shirt's outline.
  // A shirt front is flatter than an ellipse: a smaller depth keeps a chest print on the front panel longer.
  const d=B*.8,fit=frame.torso/2/Math.hypot(A*Math.cos(turn),d*Math.sin(turn)),a=A*fit,b=d*fit;
  const top=frame.top+(PRINT_TOP_MM+placement.y)*px;
  const out=[],STRIPS=Math.max(48,Math.ceil(placement.w*px*1.5));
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
