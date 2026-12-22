// S21 solid mode: only matching pixels connected to the image border are removed.
export function removeSolidBackground(rgba:Uint8ClampedArray,width:number,height:number,tolerance=35) {
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>16000000||rgba.length!==width*height*4||!Number.isInteger(tolerance)||tolerance<5||tolerance>100)throw new Error("Invalid image or tolerance");
  const output=new Uint8ClampedArray(rgba),seen=new Uint8Array(width*height),queue=new Uint32Array(width*height);
  let head=0,tail=0;
  const transparent=rgba[3]===0;
  const add=(index:number)=>{
    if(seen[index])return;seen[index]=1;
    const p=index*4;
    if(rgba[p+3]===0||(!transparent&&Math.max(Math.abs(rgba[p]-rgba[0]),Math.abs(rgba[p+1]-rgba[1]),Math.abs(rgba[p+2]-rgba[2]))<=tolerance)){queue[tail++]=index;output[p+3]=0;}
  };
  for(let x=0;x<width;x++){add(x);add((height-1)*width+x);}
  for(let y=0;y<height;y++){add(y*width);add(y*width+width-1);}
  while(head<tail){const index=queue[head++],x=index%width;if(x>0)add(index-1);if(x<width-1)add(index+1);if(index>=width)add(index-width);if(index<(height-1)*width)add(index+width);}
  return output;
}

// S21 subject mode: the provider sees a padded copy at a supported size; only its alpha is reused.
export type SegmentationLayout={size:"1024x1024"|"1536x1024"|"1024x1536";width:number;height:number;left:number;top:number;innerWidth:number;innerHeight:number};
export function segmentationLayout(width:number,height:number):SegmentationLayout {
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>16000000)throw new Error("Invalid image");
  const ratio=width/height,[w,h]=ratio>1.25?[1536,1024]:ratio<0.8?[1024,1536]:[1024,1024];
  const scale=Math.min(w/width,h/height),innerWidth=Math.max(1,Math.round(width*scale)),innerHeight=Math.max(1,Math.round(height*scale));
  return {size:`${w}x${h}` as SegmentationLayout["size"],width:w,height:h,left:Math.floor((w-innerWidth)/2),top:Math.floor((h-innerHeight)/2),innerWidth,innerHeight};
}

// The provider often re-centres or rescales the part it keeps, so its transparency must be put back in place before use.
export type Fit={sx:number;sy:number;tx:number;ty:number;error:number};
type Point=[x:number,y:number,r:number,g:number,b:number];
/** Average of f×f blocks; colours are weighted by alpha. */
function shrink(rgba:Uint8ClampedArray,width:number,height:number,f:number){
  const w=Math.floor(width/f),h=Math.floor(height/f),out=new Uint8ClampedArray(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let r=0,g=0,b=0,a=0;
    for(let j=0;j<f;j++)for(let i=0;i<f;i++){const p=((y*f+j)*width+x*f+i)*4,k=rgba[p+3];r+=rgba[p]*k;g+=rgba[p+1]*k;b+=rgba[p+2]*k;a+=k;}
    const q=(y*w+x)*4;if(a){out[q]=r/a;out[q+1]=g/a;out[q+2]=b/a;}out[q+3]=a/(f*f);
  }
  return {data:out,width:w,height:h};
}
type Move={sx:number;sy:number;dx:number;dy:number};
type Level={width:number;height:number;views:Uint8ClampedArray[];kept:Point[];rim:Point[]};
/** One zoom level: the sent picture, kept pixels of the reply, and removed pixels just outside their edge paired with the kept colour beside them. */
function level(source:Uint8ClampedArray,tinted:Uint8ClampedArray|undefined,reply:Uint8ClampedArray,width:number,height:number,f:number,reach:number,limit:number,back:[number,number,number]|null):Level{
  const small=shrink(source,width,height,f),cut=shrink(reply,width,height,f),w=small.width,h=small.height,d=cut.data,kept:Point[]=[],rim:Point[]=[];
  // On a plain background a half-covered pixel can be compared too, which keeps thin lines visible in small copies.
  const least=back?40:140,mix=(p:number,k:number)=>back?back[k]+(d[p+k]-back[k])*d[p+3]/255:d[p+k];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const p=(y*w+x)*4;if(d[p+3]<=least)continue;
    const colour=[mix(p,0),mix(p,1),mix(p,2)] as const;kept.push([x,y,...colour]);
    if(d[p+3]>140)for(const [dx,dy] of [[reach,0],[-reach,0],[0,reach],[0,-reach]])if(x+dx>=0&&y+dy>=0&&x+dx<w&&y+dy<h&&d[((y+dy)*w+x+dx)*4+3]<20)rim.push([x+dx,y+dy,...colour]);
  }
  // A fixed stride that shares no pattern with the rows gives an even, repeatable spread.
  const pick=(all:Point[])=>all.length<=limit?all:Array.from({length:limit},(_,i)=>all[Math.floor(((i*.6180339887)%1)*all.length)]);
  return {width:w,height:h,views:[small.data,...(tinted?[shrink(tinted,width,height,f).data]:[])],kept:pick(kept),rim:pick(rim)};
}
/** How badly a move fits: colour difference inside the kept part, less the contrast just outside it. */
function misfit(l:Level,centre:[number,number],near:[number,number],t:Move,stop=Infinity,pull=8){
  const {width:w,height:h,views,kept,rim}=l;
  const gap=(q:Point)=>{
    const px=Math.round((q[0]-centre[0])*t.sx+centre[0]+t.dx),py=Math.round((q[1]-centre[1])*t.sy+centre[1]+t.dy);
    if(px<0||py<0||px>=w||py>=h)return 255;
    const p=(py*w+px)*4;let best=65025;
    for(const v of views){if(v[p+3]<60)continue;const r=v[p]-q[2],g=v[p+1]-q[3],b=v[p+2]-q[4],n=r*r+g*g+b*b;if(n<best)best=n;}
    return Math.sqrt(best);
  };
  let inside=0,edge=0;
  for(let i=0;i<kept.length;i++){inside+=gap(kept[i]);if((i===15&&inside/16>stop+130)||(i===50&&inside/51>stop+85))return {total:Infinity,inside:Infinity};}
  for(const p of rim)edge+=Math.min(120,gap(p));
  inside/=kept.length;
  const away=Math.hypot(centre[0]+t.dx-near[0],centre[1]+t.dy-near[1])/Math.max(w,h);
  return {total:inside-(rim.length?edge/rim.length/2:0)+pull*away+4*Math.abs(Math.log(t.sx)),inside};
}
const bounds=(d:Uint8ClampedArray,width:number,height:number,on:(p:number)=>boolean)=>{let l=width,r=-1,t=height,b=-1;for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(on((y*width+x)*4)){if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y;}return r<l?null:{l,r:r+1,t,b:b+1};};
/** Finds where the reply's kept part sits in the picture that was sent. `tinted` is that picture with the customer's paint; `near` is where the part is expected; `back` is its plain background colour, if any. */
export function alignCutout(source:Uint8ClampedArray,reply:Uint8ClampedArray,width:number,height:number,hint:{tinted?:Uint8ClampedArray;near?:[number,number];back?:[number,number,number]|null}={}):Fit|null{
  if(source.length!==width*height*4||reply.length!==source.length)throw new Error("Mask size mismatch");
  const long=Math.max(width,height),back=hint.back??null,box=bounds(reply,width,height,p=>reply[p+3]>140);if(!box)return null;
  const centre:[number,number]=[(box.l+box.r)/2,(box.t+box.b)/2],near=hint.near??centre;
  const at=(f:number,reach:number,limit:number)=>{const l=level(source,hint.tinted,reply,width,height,f,reach,limit,back);return {f,l,c:[centre[0]/f,centre[1]/f] as [number,number],n:[near[0]/f,near[1]/f] as [number,number]};};
  const score=(v:ReturnType<typeof at>,t:Move,stop?:number)=>misfit(v.l,v.c,v.n,{...t,dx:t.dx/v.f,dy:t.dy/v.f},stop,hint.near?60:8);
  /** Small steps in position, width and height while they help. */
  function settle(v:ReturnType<typeof at>,start:Move,move:number,zoom:number,least:number){
    let t=start,now=score(v,t);
    for(;move>=least;move/=2,zoom/=2)for(let again=true,round=0;again&&round<10;round++){
      again=false;
      for(const [a,b,c,d] of [[1,0,0,0],[-1,0,0,0],[0,1,0,0],[0,-1,0,0],[0,0,1,1],[0,0,-1,-1],[0,0,1,0],[0,0,-1,0],[0,0,0,1],[0,0,0,-1]]){
        const next={dx:t.dx+a*move,dy:t.dy+b*move,sx:t.sx*(1+c*zoom),sy:t.sy*(1+d*zoom)};if(Math.abs(Math.log(next.sx/next.sy))>.16)continue;
        const c2=score(v,next);if(c2.total<now.total-1e-6){t=next;now=c2;again=true;}
      }
    }
    return {t,...now};
  }
  const rough=at(Math.max(1,Math.round(long/64)),1,160),middle=at(Math.max(1,Math.round(long/256)),1,400),full=at(1,Math.max(3,Math.round(long/300)),900);
  if(rough.l.kept.length<3||!full.l.kept.length)return null;
  const same={sx:1,sy:1,dx:0,dy:0},seeds:Move[]=[same];
  // The whole artwork was kept: its outer box gives the answer directly.
  const whole=bounds(source,width,height,p=>source[p+3]>127&&(!back||Math.hypot(source[p]-back[0],source[p+1]-back[1],source[p+2]-back[2])>60));
  if(whole){const sx=(whole.r-whole.l)/(box.r-box.l),sy=(whole.b-whole.t)/(box.b-box.t);if(Math.abs(Math.log(sx/sy))<.16&&Math.abs(Math.log(sx))<.7)seeds.push({sx,sy,dx:(whole.l+whole.r)/2-centre[0],dy:(whole.t+whole.b)/2-centre[1]});}
  let best=seeds.map(t=>settle(full,t,8,.01,.5)).sort((a,b)=>a.total-b.total)[0];
  if(best.inside>35||hint.near){
    // Otherwise try every place, size and slight stretch on a small copy, then sharpen the best ones.
    const {f,l:{width:w,height:h}}=rough,found:{t:Move;total:number}[]=[];let lead=Infinity;
    for(let step=-12;step<=12;step++)for(const ratio of [1,1.08,.925]){
      const s=1.06**step,sx=s*Math.sqrt(ratio),sy=s/Math.sqrt(ratio),halfX=(box.r-box.l)/2*sx/f,halfY=(box.b-box.t)/2*sy/f,[cx,cy]=rough.c;
      let low=Infinity,place:Move|null=null;
      for(let y=Math.floor(halfY-1);y<=h-halfY+1;y++)for(let x=Math.floor(halfX-1);x<=w-halfX+1;x++){
        const t={sx,sy,dx:(x-cx)*f,dy:(y-cy)*f},total=score(rough,t,Math.min(low,lead+20)).total;if(total<low){low=total;place=t;}
      }
      lead=Math.min(lead,low);if(place)found.push({t:place,total:low});
    }
    const sharp=found.sort((x,y)=>x.total-y.total).slice(0,8).map(x=>settle(middle,x.t,f,.03,1)).sort((x,y)=>x.total-y.total).slice(0,2);
    best=[best,...sharp.map(x=>settle(full,x.t,4,.005,.5))].sort((x,y)=>x.total-y.total)[0];
  }
  const {t}=best;let {inside}=best;
  if(back){
    // Single lines may have drifted a little and `cutOut` allows for that, so the closest colour nearby decides whether it is the same picture.
    const drift=Math.round(long/60),step=Math.max(1,Math.round(drift/4)),{kept,views}=full.l,used=kept.slice(0,300);inside=0;
    for(const [x,y,r,g,b] of used){
      const px=Math.round((x-centre[0])*t.sx+centre[0]+t.dx),py=Math.round((y-centre[1])*t.sy+centre[1]+t.dy);let low=255;
      for(let j=py-drift;j<=py+drift;j+=step)for(let i=px-drift;i<=px+drift;i+=step)if(i>=0&&j>=0&&i<width&&j<height)for(const v of views){const p=(j*width+i)*4;if(v[p+3]>60)low=Math.min(low,Math.hypot(v[p]-r,v[p+1]-g,v[p+2]-b));}
      inside+=low/used.length;
    }
  }
  return {sx:t.sx,sy:t.sy,tx:centre[0]*(1-t.sx)+t.dx,ty:centre[1]*(1-t.sy)+t.dy,error:inside};
}

/** The single colour around the artwork, or null for a photo or a busy edge. */
export function plainBackground(rgba:Uint8ClampedArray,width:number,height:number):[number,number,number]|null{
  const edge:number[]=[];for(let x=0;x<width;x++)edge.push(x,(height-1)*width+x);for(let y=0;y<height;y++)edge.push(y*width,y*width+width-1);
  if(edge.some(i=>rgba[i*4+3]<250))return null;
  const colour=[0,1,2].map(c=>edge.map(i=>rgba[i*4+c]).sort((a,b)=>a-b)[edge.length>>1]) as [number,number,number];
  return edge.filter(i=>Math.hypot(...colour.map((v,c)=>rgba[i*4+c]-v))<30).length>edge.length*.9?colour:null;
}
/** Splits an aligned mask into zones for `cutOut`: red = surely inside, green = near or inside, blue = the mask itself. */
export function maskZones(mask:Uint8ClampedArray,width:number,height:number,reach:number){
  const n=width*height,out=new Uint8ClampedArray(n*4);
  const spread=(value:(i:number)=>number)=>{ // distance to the nearest marked pixel along rows, then columns
    const pass=new Uint8Array(n),done=new Uint8Array(n);
    const run=(from:(i:number)=>number,to:Uint8Array,lines:number,length:number,line:number,step:number)=>{for(let l=0;l<lines;l++)for(const dir of [1,-1]){let left=0;for(let k=dir>0?0:length-1;k>=0&&k<length;k+=dir){const i=l*line+k*step;left=from(i)?reach+1:left-1;if(left>0)to[i]=1;}}};
    run(value,pass,height,width,width,1);run(i=>pass[i],done,width,height,1,width);return done;
  };
  const near=spread(i=>mask[i*4+3]>127?1:0),holes=spread(i=>mask[i*4+3]>127?0:1);
  for(let i=0;i<n;i++){out[i*4]=holes[i]?0:255;out[i*4+1]=near[i]?255:0;out[i*4+2]=mask[i*4+3];out[i*4+3]=255;}
  return out;
}
/** Cuts the original with aligned zones. On a photo the mask itself is used. On a plain background the zones only say which separate pieces to keep: their shape comes from the original, and the background colour mixed into soft edges is taken out. */
export function cutOut(original:Uint8ClampedArray,zones:Uint8ClampedArray,width:number,background:[number,number,number]|null){
  if(original.length!==zones.length||original.length%(width*4))throw new Error("Mask size mismatch");
  const output=new Uint8ClampedArray(original),n=original.length/4,height=n/width;
  if(!background){for(let i=0;i<n;i++)output[i*4+3]=Math.min(original[i*4+3],zones[i*4+2]);return output;}
  const ink=new Uint16Array(n),piece=new Int32Array(n),queue=new Uint32Array(n),verdict=[0]; // verdict: 0 drop, 1 keep, 2 keep only the marked side
  for(let i=0;i<n;i++)ink[i]=Math.hypot(original[i*4]-background[0],original[i*4+1]-background[1],original[i*4+2]-background[2]);
  for(let start=0;start<n;start++)if(ink[start]>=45&&!piece[start]){
    const id=verdict.length;let head=0,tail=0,near=0;piece[start]=id;queue[tail++]=start;
    while(head<tail){
      const at=queue[head++],x=at%width;if(zones[at*4+1]>127)near++;
      for(let dy=-width;dy<=width;dy+=width)for(let dx=-1;dx<=1;dx++){const to=at+dy+dx;if(to>=0&&to<n&&x+dx>=0&&x+dx<width&&ink[to]>=45&&!piece[to]){piece[to]=id;queue[tail++]=to;}}
    }
    verdict.push(near>tail*.6?1:near<tail*.2?0:2);
  }
  for(let i=0;i<n;i++){
    const p=i*4,x=i%width,y=(i-x)/width;let from=i,most=ink[i];
    // Soft pixels follow the strongest colour beside them.
    if(most>=18&&!(x>2&&x<width-3&&y>2&&y<height-3&&piece[i]&&piece[i-3]&&piece[i+3]&&piece[i-3*width]&&piece[i+3*width]))
      for(let j=Math.max(0,y-3);j<=Math.min(height-1,y+3);j++)for(let k=Math.max(0,x-3);k<=Math.min(width-1,x+3);k++)if(ink[j*width+k]>most){from=j*width+k;most=ink[from];}
    const id=piece[i]||piece[from],state=verdict[id];let alpha=0;
    if(zones[p]>127&&(!id||state))alpha=255; // background-coloured parts well inside the subject, such as white eyes
    else if(id&&ink[i]>=18&&(state===1||(state===2&&zones[p+1]>127))){
      const share=ink[i]/most;alpha=share>.85?255:share*255;
      if(share<=.85)for(let k=0;k<3;k++)output[p+k]=background[k]+(original[p+k]-background[k])/share;
    }
    output[p+3]=Math.min(original[p+3],alpha);
  }
  return output;
}
