// Bilinear sampling in premultiplied alpha avoids dark cutout edges.
export function samplePrint(data,width,height,x,y){
  x=Math.max(0,Math.min(width-1,x));y=Math.max(0,Math.min(height-1,y));
  const x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0;
  let alpha=0,r=0,g=0,b=0;
  for(const [dx,dy,weight] of [[0,0,(1-fx)*(1-fy)],[1,0,fx*(1-fy)],[0,1,(1-fx)*fy],[1,1,fx*fy]]){
    const p=(Math.min(height-1,y0+dy)*width+Math.min(width-1,x0+dx))*4,a=data[p+3]*weight;
    alpha+=a;r+=data[p]*a;g+=data[p+1]*a;b+=data[p+2]*a;
  }
  return alpha?[r/alpha,g/alpha,b/alpha,alpha]:[0,0,0,0];
}

// Each destination pixel is assigned, never composited twice across mesh seams.
export function rasterPrint(source,sw,sh,width,height,triangles){
  const out=new Uint8ClampedArray(width*height*4);
  for(const {source:s,target:t} of triangles){
    const [a,b,c]=t,den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);
    if(Math.abs(den)<1e-8)continue;
    const minX=Math.max(0,Math.floor(Math.min(...t.map(p=>p[0])))),maxX=Math.min(width-1,Math.ceil(Math.max(...t.map(p=>p[0]))));
    const minY=Math.max(0,Math.floor(Math.min(...t.map(p=>p[1])))),maxY=Math.min(height-1,Math.ceil(Math.max(...t.map(p=>p[1]))));
    for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
      const px=x+.5,py=y+.5;
      const u=((b[1]-c[1])*(px-c[0])+(c[0]-b[0])*(py-c[1]))/den;
      const v=((c[1]-a[1])*(px-c[0])+(a[0]-c[0])*(py-c[1]))/den,w=1-u-v;
      if(u< -1e-7||v< -1e-7||w< -1e-7)continue;
      const sample=samplePrint(source,sw,sh,u*s[0][0]+v*s[1][0]+w*s[2][0]-.5,u*s[0][1]+v*s[1][1]+w*s[2][1]-.5);
      out.set(sample,(y*width+x)*4);
    }
  }
  return out;
}

// How each print method looks on the garment (appearance only). Returns [r,g,b,alpha,light] for one pixel.
// light is the garment light/texture factor; x,y are canvas pixels for stitch and halftone patterns.
// Fewer inks/threads: snap hue, saturation and lightness separately, so a colour keeps its hue
// (snapping R, G and B one by one turns dark blue into grey and adds stray teal).
function inks(r,g,b,n,t=.5){
  const max=Math.max(r,g,b)/255,min=Math.min(r,g,b)/255,l=(max+min)/2,d=max-min;
  let h=0,s=0;
  if(d){s=d/(1-Math.abs(2*l-1));h=max===r/255?((g-b)/255/d+6)%6:max===g/255?(b-r)/255/d+2:(r-g)/255/d+4;}
  // t=.5 rounds to the nearest ink; a varying t between 0 and 1 dithers between the two nearest inks (gradients).
  const snap=(v,k)=>Math.min(k,Math.floor(v*k+t))/k;
  // Hue is never dithered, so flat colours such as yellow text stay solid; with gradients (halftone / thread blending) hue is kept as is.
  h=t===.5?Math.round(h/6*12)/12*6:h;s=snap(Math.min(1,s),3);const L=snap(l,n);
  const c=(1-Math.abs(2*L-1))*s,X=c*(1-Math.abs(h%2-1)),m=L-c/2;
  const [R,G,B]=[[c,X,0],[X,c,0],[0,c,X],[0,X,c],[X,0,c],[c,0,X]][Math.floor(h)%6];
  return [(R+m)*255,(G+m)*255,(B+m)*255];
}
const edge=(a,mid)=>Math.max(0,Math.min(255,(a-mid)*4+128));
// Gradient patterns: screen print mixes two inks with 45° halftone dots; embroidery alternates two threads across the stitches.
const TAU=Math.PI*2;
// Round AM dots on a 1.6 mm grid turned 22.5° (a standard screen angle, owner reference photos 2026-12-03): the value is the
// share of the cell a dot of this radius covers, so a darker tone grows a bigger round dot (the old cosine sum drew diamonds
// that read as diagonal hatching).
const HT_A=Math.PI/8,HT_C=Math.cos(HT_A),HT_S=Math.sin(HT_A);
const halftone=(x,y)=>{const u=(x*HT_C+y*HT_S)/4,v=(-x*HT_S+y*HT_C)/4,du=u-Math.round(u),dv=v-Math.round(v);return Math.min(1,Math.PI*(du*du+dv*dv));};
const threadMix=(x,y)=>((x+y)/2.4+.35*Math.sin((x-y)*.7))%1;
// Spot inks / threads (owner request 2026-11-25, realism): a real screen printer, vinyl cutter or embroiderer picks
// the design's own few colours, so the palette is taken from the artwork (k-means), not from a fixed colour grid.
/** @param {Uint8ClampedArray} p RGBA pixels @param {number} k colours */
export function inkPalette(p,k){
  const pts=[];const step=Math.max(1,Math.floor(p.length/4/6000));
  for(let q=0;q<p.length;q+=4*step)if(p[q+3]>128)pts.push([p[q],p[q+1],p[q+2]]);
  if(!pts.length)return [];
  const dist=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;
  const c=[pts[0].slice()];// farthest-point start keeps small but distinct colours (text, outlines)
  while(c.length<k){let best=null,bd=-1;for(const v of pts){const d=Math.min(...c.map(x=>dist(v,x)));if(d>bd){bd=d;best=v;}}if(bd<64)break;c.push(best.slice());}
  for(let it=0;it<8;it++){const s=c.map(()=>[0,0,0,0]);
    for(const v of pts){let j=0,bd=1e9;c.forEach((x,i)=>{const d=dist(v,x);if(d<bd){bd=d;j=i;}});s[j][0]+=v[0];s[j][1]+=v[1];s[j][2]+=v[2];s[j][3]++;}
    s.forEach((t,i)=>{if(t[3])c[i]=[t[0]/t[3],t[1]/t[3],t[2]/t[3]];});}
  return c;
}
/** Nearest ink; with a threshold t (0–1) a pixel between two inks picks the second one in proportion (halftone / thread mix). */
export function paletteInk(pal,r,g,b,t){
  let i1=0,i2=0,d1=1e12,d2=1e12;
  pal.forEach((c,i)=>{const d=(c[0]-r)**2+(c[1]-g)**2+(c[2]-b)**2;if(d<d1){d2=d1;i2=i1;d1=d;i1=i;}else if(d<d2){d2=d;i2=i;}});
  if(t===undefined||pal.length<2)return pal[i1];
  const w=Math.sqrt(d1)/(Math.sqrt(d1)+Math.sqrt(d2)||1);return t<w?pal[i2]:pal[i1];
}
// Embroidery stitch relief at x,y (0.4 mm units). tangent: direction along a narrow stroke or region border (radians) → satin
// threads run across it; null → tatami fill: 45° rows with needle breaks staggered like bricks (reference photos 2026-12-03).
export function stitchRidge(x,y,tangent){
  if(tangent!==null&&tangent!==undefined){const s=x*Math.cos(tangent)+y*Math.sin(tangent),t=Math.abs(Math.sin(s*1.05));return .8+.22*t+.12*t**8;}
  const row=(x+y)*.7071,along=(x-y)*.7071,t=Math.abs(Math.sin(row*1.4)),brk=((along+Math.floor(row/2.24)*3.3)%10+10)%10<.8?.88:1;
  return (.84+.16*t)*brk;
}
export function methodLook(method,r,g,b,a,light,x,y,gradient=false,palette,tangent){
  switch(method){
    case 'screen_print':{ // thick matte ink, a few flat inks, slight fabric texture through it
      const t=1+(light-1)*.6;return [...(palette?.length?paletteInk(palette,r,g,b,gradient?halftone(x,y):undefined):inks(r,g,b,6,gradient?halftone(x,y):.5)).map(v=>v*t),edge(a,96)];}
    case 'vinyl':{ // flat film with crisp edges; its sheen now comes from the garment folds (methodLight), not a fixed stripe
      return [...(palette?.length?paletteInk(palette,r,g,b):inks(r,g,b,4)),edge(a,128)];}
    case 'embroidery':{ // thread colours with diagonal stitch ridges
      // Fine diagonal stitches only (the extra horizontal wave showed as scan lines on photos).
      // satin stitches: rounded thread ridges about 1.5 px apart with a highlight on each crest (raised, slightly glossy thread)
      const ridge=tangent===undefined?(t=>.8+.22*t+.12*t**8)(Math.abs(Math.sin((x-y)*1.05))):stitchRidge(x,y,tangent);return [...(palette?.length?paletteInk(palette,r,g,b,gradient?threadMix(x,y):undefined):inks(r,g,b,5,gradient?threadMix(x,y):.5)).map(v=>v*ridge),edge(a,110)];}
    case 'sublimation':{ // dye inside the fibres: vivid, no ink layer, slightly translucent
      const t=1+(light-1)*1.6,l=(r+g+b)/3,v=1.1;return [(l+(r-l)*v)*t,(l+(g-l)*v)*t,(l+(b-l)*v)*t,a*.9];}
    default:{ // DTG: water-based ink soaks into the cotton: a little less contrast and saturation, soft edges
      const l=(r+g+b)/3,v=.9,m=c=>(128+(l+(c-l)*v-128)*.94)*light;return [m(r),m(g),m(b),a*.96];}
  }
}

// How strongly each method's ink takes the garment's folds and texture (thick screen ink and vinyl film hide more).
export function methodLight(method,light,dark=false){
  // DTG on a dark garment prints on a white underbase that smooths the surface: fabric texture shows only about a third.
  const k={screen_print:.6,vinyl:.25,embroidery:.5,sublimation:1.6}[method]??(dark?.3:1);
  // Vinyl film: semi-gloss, so the lit side of each fold gets a highlight on top of its (weak) shading.
  return 1+(light-1)*k+(method==='vinyl'?.9*Math.max(0,light-1):0);
}
// DTG on a dark garment (white underbase): colours a little lighter and chalkier than on white cotton.
// Owner 2026-12-03: stronger — clearly lighter and chalkier, and the print must stay clean (see printLookUrl / methodLight).
export function dtgUnderbase(r,g,b){const l=(r+g+b)/3,m=c=>Math.min(255,(l+(c-l)*.74)*.88+30);return [m(r),m(g),m(b)];}

// How the fabric changes the ink (appearance only). Returns the adjusted garment light factor.
// Cotton absorbs ink and shows its weave; polyester is smoother with a slight sheen; khaki twill shows diagonal ribs.
export function fabricFeel(material,light,x,y){
  const m=(material??'').toLowerCase();
  if(m.includes('kaki')||m.includes('khaki'))return (1+(light-1)*1.3)*(1+.05*Math.sin((x+y)*1.4));
  if(m.includes('polyester')&&!m.includes('cotton'))return (1+(light-1)*.6)*(1+.05*Math.max(0,Math.sin((x-y)*.03)));
  if(m.includes('65/35'))return 1+(light-1)*.9;
  return (1+(light-1)*1.15)*(1+.02*Math.sin(x*2.1)*Math.sin(y*2.1));
}

// The fabric over the whole garment (appearance only), as a brightness factor. x,y are millimetres on the garment.
// Textures are drawn larger than the real yarn: a screen pixel is 1.5–3 mm, so true-to-scale weave vanished and every
// fabric looked the same. Cotton: matte speckle; 65/35: vertical heather streaks; polyester: smooth; khaki: twill ribs.
const hash=(i,j)=>{const v=Math.sin(i*127.1+j*311.7)*43758.5453;return v-Math.floor(v);};
// Smooth random value from -1 to 1 on a grid of w×h mm cells (never forms stripes of its own).
const noise=(x,y,w,h)=>{const u=x/w,v=y/h,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
  return ((hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b)*2-1;};
const kindOf=material=>{const m=(material??'').toLowerCase();
  if(m.includes('kaki')||m.includes('khaki'))return 'khaki';
  if(m.includes('polyester')&&!m.includes('cotton'))return 'polyester';
  if(m.includes('65/35'))return 'blend';
  return m.includes('cotton')?'cotton':null;};
// Called for every pixel of every mockup frame: remember the answer per material name.
const kinds=new Map();
const fabricKind=material=>{if(!kinds.has(material))kinds.set(material,kindOf(material));return kinds.get(material);};
// Real knit from a CC0 scan (ambientCG Fabric019, see public/design-templates/fabric/README.md), loaded in the browser by
// loadFabricTiles(); until then (and in Node tests) cotton uses the procedural grain below. One stitch ≈ 5 mm on screen.
const tiles={};const KNIT_MM=280;
export async function loadFabricTiles(base="/design-templates/fabric"){
  if(tiles.cotton||typeof document==="undefined")return;
  // onload, not img.decode(): decode() never settled in the desktop preview pane and blocked the 360° view.
  // 5 s cap: on a slow or failed load the procedural grain is used and the view is never held up.
  const img=new Image();await new Promise((ok,fail)=>{const t=setTimeout(()=>fail(new Error("fabric tile timeout")),5000);
    img.onload=()=>{clearTimeout(t);ok();};img.onerror=()=>{clearTimeout(t);fail(new Error("fabric tile failed"));};img.src=`${base}/cotton-knit.png`;});
  const c=document.createElement("canvas");c.width=img.width;c.height=img.height;const x=c.getContext("2d");x.drawImage(img,0,0);
  const p=x.getImageData(0,0,c.width,c.height).data,v=new Float32Array(c.width*c.height);for(let i=0;i<v.length;i++)v[i]=(p[i*4]-128)/40;
  tiles.cotton={w:c.width,h:c.height,v};
}
// Bilinear, wrapping sample of a tile at x,y mm (one standard deviation = 1).
const tileAt=(t,x,y,period)=>{const u=((x/period)%1+1)%1*t.w,w=((y/period)%1+1)%1*t.h,i=Math.floor(u),j=Math.floor(w),a=u-i,b=w-j,
  at=(m,n)=>t.v[(n%t.h)*t.w+(m%t.w)];return (at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b;};
export function garmentFeel(material,x,y){
  const kind=fabricKind(material);
  if(kind==='cotton'&&tiles.cotton)return 1+.045*tileAt(tiles.cotton,x,y,KNIT_MM)+.015*noise(x,y,6,6);
  switch(kind){
    // Owner's material sheet 2026-12-03: softer twill (was ±13%, read as fake stripes) broken up by warp/weft slub noise.
    // Period kept at 6 mm, not the sheet's 2.2–3 mm: below ~2 screen pixels the ribs vanish or turn into moiré.
    // twill halved again by the owner 2026-12-03 (±4.5% → ±2.25%)
    case 'khaki':return 1+.0225*Math.sin((x+y)*2*Math.PI/6)+.025*(noise(x,y,1.8,7)+noise(x+31,y+17,7,1.8))/2+.015*noise(x,y,4,4);
    case 'polyester':return 1;  // smooth: its look comes from the sheen in garmentShade
    // Heather: vertically stretched (1:5) noise from two offset layers, so no fixed grid or hard vertical lines,
    // plus sparse light flecks (the polyester fibres that do not take the dye as deep as cotton).
    case 'blend':{const fleck=hash(Math.floor(x/2.5)+7,Math.floor(y/2.5)+3)>.9?.08:0;
      return 1+.045*(noise(x,y,1.8,9)*.6+noise(x+13.7,y+41.3,2.6,13)*.4)+fleck;}
    // fine, soft knit grain (the stronger speckle read as sand or sensor noise)
    case 'cotton':return 1+.035*noise(x,y,1.6,1.6)+.02*noise(x,y,6,6);
    default:return 1;
  }
}
/** One colour channel of a garment pixel. lum: the pixel's brightness; mean: the garment's average brightness;
 * broad: the brightness blurred over ~2 cm (the folds without the weave); feel: the garmentFeel factor there.
 * Polyester: glossy, so fold contrast rises and the lit side of each fold gets a soft white highlight.
 * Cotton: matte, so highlights are pulled down and shadows lifted a little. Texture is added in levels so it also
 * shows on black and does not burn out white. */
export function garmentShade(material,value,lum,mean,feel,broad=lum){
  const kind=fabricKind(material),tex=(feel-1)*Math.max(80,Math.min(105,lum));
  if(kind==='polyester'){
    // lit: how far this fold rises above the garment's average, relative to the garment's own brightness
    const fold=broad-mean,lit=Math.min(1,Math.max(0,fold/(.35*mean+18)));
    // White polyester burned out: on light garments the hollows of the folds go up to 12% darker (owner, 2026-12-03;
    // the sheet's 6% barely showed on the near-white photo) so the lit ridges read as sheen.
    const hollow=mean>170?.12*value*Math.min(1,Math.max(0,-fold/(.08*mean+8))):0;
    return value+.35*fold+.25*(lum-broad)+55*lit**1.6*(1-value/300)-hollow;
  }
  if(kind==='cotton')return value-.18*(lum-mean)+tex;
  // khaki and 65/35: the sheet asks ~1.4× more texture on black/navy than on white (white shows texture more easily)
  if(kind==='khaki'||kind==='blend')return value+.12*(lum-mean)+(feel-1)*(mean>150?85:112);
  return value+.12*(lum-mean)+tex;
}

// Opaque ink retains its own colour; fabric contributes only folds and fine texture.
// Both are differences from the garment's own brightness under the print, so dark fabric does not darken the ink.
export function inkLight(luminance,localMean,fabricMean){
  const shape=Math.max(.75,Math.min(1.08,1+(luminance-fabricMean)/235));
  const texture=Math.max(.85,Math.min(1.12,1+(luminance-localMean)/235));
  return Math.max(.7,Math.min(1.12,shape*texture));
}
