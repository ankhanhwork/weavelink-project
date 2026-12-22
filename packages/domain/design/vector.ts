// MFG-05 vector logos (owner request 2026-12-22): flat colours in, one closed set of SVG paths out.
export type Rgb=[number,number,number];
const distance=(p:Uint8ClampedArray,i:number,c:Rgb)=>(p[i]-c[0])**2+(p[i+1]-c[1])**2+(p[i+2]-c[2])**2;
/** Visible pixels to read colours from: flat areas only, so the soft edges of a blurry image do not become colours of their own. */
function samples(rgba:Uint8ClampedArray,width:number) {
  const step=4*Math.max(1,Math.floor(rgba.length/4/12000)),all:number[]=[],flat:number[]=[];
  const same=(i:number,j:number)=>j<0||j>=rgba.length||(rgba[j+3]>=128&&Math.abs(rgba[i]-rgba[j])+Math.abs(rgba[i+1]-rgba[j+1])+Math.abs(rgba[i+2]-rgba[j+2])<18);
  for(let i=0;i<rgba.length;i+=step)if(rgba[i+3]>=128){all.push(i);if([12,-12,12*width,-12*width].every(d=>same(i,i+d)))flat.push(i);}
  return {all,main:flat.length>=all.length/5?flat:all};
}
/** Colours of the flat areas (k-means on a sample), and the share of those pixels none of them describes (more than 40 away in RGB). */
function flatColours(rgba:Uint8ClampedArray,sample:number[],count:number):{colours:Rgb[];missed:number} {
  if(!sample.length)return {colours:[],missed:0};
  const nearest=(i:number)=>{let best=0,d=Infinity;colours.forEach((c,n)=>{const x=distance(rgba,i,c);if(x<d){d=x;best=n;}});return {best,d};};
  // Start from the most common colour, then keep adding the colour that would remove the most error.
  const buckets=new Map<number,{n:number;i:number}>();
  for(const i of sample){const k=(rgba[i]>>4)<<8|(rgba[i+1]>>4)<<4|rgba[i+2]>>4,b=buckets.get(k);if(b)b.n++;else buckets.set(k,{n:1,i});}
  const list=[...buckets.values()].sort((a,b)=>b.n-a.n),colours:Rgb[]=[];
  while(colours.length<Math.min(count,list.length)){
    const next=colours.length?list.reduce((a,b)=>b.n*nearest(b.i).d>a.n*nearest(a.i).d?b:a):list[0];
    if(colours.length&&nearest(next.i).d===0)break;
    colours.push([rgba[next.i],rgba[next.i+1],rgba[next.i+2]]);
  }
  for(let round=0;round<8;round++){
    const sums=colours.map(()=>[0,0,0,0]);
    for(const i of sample){const s=sums[nearest(i).best];s[0]+=rgba[i];s[1]+=rgba[i+1];s[2]+=rgba[i+2];s[3]++;}
    sums.forEach((s,n)=>{if(s[3])colours[n]=[Math.round(s[0]/s[3]),Math.round(s[1]/s[3]),Math.round(s[2]/s[3])];});
  }
  return {colours,missed:sample.filter(i=>nearest(i).d>1600).length/sample.length};
}
/** Squared distance to the straight line of mixes between two colours. */
function offLine(rgba:Uint8ClampedArray,i:number,a:Rgb,b:Rgb) {
  const v=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],p=[rgba[i]-a[0],rgba[i+1]-a[1],rgba[i+2]-a[2]],long=v[0]**2+v[1]**2+v[2]**2;
  const t=long?Math.min(1,Math.max(0,(p[0]*v[0]+p[1]*v[1]+p[2]*v[2])/long)):0;
  return (p[0]-t*v[0])**2+(p[1]-t*v[1])**2+(p[2]-t*v[2])**2;
}
/**
 * Colours used only in thin strokes, such as small text, which have no flat area. Soft edges are mixes of two known
 * colours, next to one of them; other pixels belong to a new colour. Compression spreads that colour over many shades, so a candidate
 * counts every pixel that is a mix of it and a known colour, not only the pixels of its own shade.
 */
function thinColours(rgba:Uint8ClampedArray,width:number,all:number[],flat:Rgb[],limit=8,apart=4900) {
  const known=[...flat];
  // Which known colours each part of the image shows: a soft edge lies next to at least one of its two colours.
  const cell=Math.max(4,Math.round(width/60)),columns=Math.ceil(width/cell)+2,seen=new Map<number,number>();
  const place=(i:number)=>(Math.floor(Math.floor(i/4/width)/cell)+1)*columns+Math.floor(i/4%width/cell)+1;
  for(const i of all)flat.forEach((c,n)=>{if(distance(rgba,i,c)<1600)seen.set(place(i),(seen.get(place(i))??0)|1<<n);});
  const nearby=(i:number)=>{let mask=0;const at=place(i);for(const y of [-columns,0,columns])for(const x of [-1,0,1])mask|=seen.get(at+y+x)??0;return mask;};
  const offEdges=(i:number)=>{const mask=nearby(i);let best=Infinity;flat.forEach((a,n)=>flat.forEach((b,m)=>{if(m>=n&&(!mask||mask&(1<<n|1<<m)))best=Math.min(best,offLine(rgba,i,a,b));}));return best;};
  let far=all.map(i=>({i,d:offEdges(i)})).filter(p=>p.d>apart);
  while(known.length<limit){
    const shades=new Map<number,{n:number;d:number;sum:Rgb}>();
    for(const {i,d} of far){
      const k=(rgba[i]>>5)<<6|(rgba[i+1]>>5)<<3|rgba[i+2]>>5,s=shades.get(k)??{n:0,d:0,sum:[0,0,0]};
      s.n++;s.d+=d;s.sum=[s.sum[0]+rgba[i],s.sum[1]+rgba[i+1],s.sum[2]+rgba[i+2]];shades.set(k,s);
    }
    let best:{colour:Rgb;n:number;d:number}|undefined;
    for(const s of [...shades.values()].sort((a,b)=>b.d-a.d).slice(0,24)){
      const colour=s.sum.map(x=>Math.round(x/s.n)) as Rgb,mixes=far.filter(({i})=>known.some(k=>offLine(rgba,i,colour,k)<1600));
      const d=mixes.reduce((t,p)=>t+p.d,0);if(!best||d>best.d)best={colour,n:mixes.length,d};
    }
    if(!best||best.n<Math.max(4,all.length*.001))break;
    const {colour}=best;known.push(colour);
    far=far.map(p=>({i:p.i,d:Math.min(p.d,...known.map(k=>offLine(rgba,p.i,colour,k)))})).filter(p=>p.d>apart);
  }
  return known.slice(flat.length);
}
function analyse(rgba:Uint8ClampedArray,width:number) {
  const {all,main}=samples(rgba,width);let flat:ReturnType<typeof flatColours>={colours:[],missed:1};
  for(let count=1;count<=8;count++){flat=flatColours(rgba,main,count);if(flat.missed<.004)return {all,main,flat,thin:thinColours(rgba,width,all,flat.colours),fits:true};}
  return {all,main,flat,thin:[] as Rgb[],fits:false};
}
/** Main colours of the artwork: flat areas first, then colours found only in thin strokes. */
export function mainColours(rgba:Uint8ClampedArray,width:number,count:number):{colours:Rgb[]} {
  const {all,main,flat,thin,fits}=analyse(rgba,width);
  if(count<=flat.colours.length)return {colours:flatColours(rgba,main,count).colours};
  // Asked for more colours than suggested: also accept thin colours that differ less, before splitting a flat one.
  const wanted=count-flat.colours.length,extra=thin.length<wanted&&fits?thinColours(rgba,width,all,flat.colours,count,600):thin.slice(0,wanted);
  return {colours:[...flatColours(rgba,main,count-extra.length).colours,...extra]};
}
/** Fewest colours (1–8) that describe the artwork well; `photo` when even eight do not. */
export function suggestColours(rgba:Uint8ClampedArray,width:number) {
  const {flat,thin,fits}=analyse(rgba,width);
  return fits?{count:Math.max(1,flat.colours.length+thin.length),photo:false}:{count:8,photo:flat.missed>.03};
}
/** Paints every pixel with its nearest colour, or fully transparent, and clears one-pixel fringes left by soft edges. */
export function flatten(rgba:Uint8ClampedArray,width:number,height:number,colours:Rgb[]) {
  const none=colours.length,index=new Uint8Array(width*height),output=new Uint8ClampedArray(rgba.length),votes=new Uint8Array(none+1);
  for(let n=0;n<index.length;n++){
    if(rgba[n*4+3]<128){index[n]=none;continue;}
    let best=Infinity;colours.forEach((c,k)=>{const d=distance(rgba,n*4,c);if(d<best){best=d;index[n]=k;}});
  }
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    votes.fill(0);let pick=index[y*width+x];
    for(let j=Math.max(0,y-1);j<=Math.min(height-1,y+1);j++)for(let i=Math.max(0,x-1);i<=Math.min(width-1,x+1);i++)votes[index[j*width+i]]++;
    for(let k=0;k<=none;k++)if(votes[k]>votes[pick])pick=k;
    if(pick<none){const o=(y*width+x)*4;output[o]=colours[pick][0];output[o+1]=colours[pick][1];output[o+2]=colours[pick][2];output[o+3]=255;}
  }
  return output;
}
export const MAX_SVG=2097152;
const head=/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 [1-9]\d{0,4} [1-9]\d{0,4}">$/,path=/^<path fill="#[0-9a-f]{6}" stroke="#[0-9a-f]{6}" fill-rule="evenodd" stroke-linejoin="round" d="[MLQZ0-9 .-]+"$/;
export const logoSvg=(width:number,height:number,paths:{colour:Rgb;d:string}[])=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${paths.map(p=>{const hex="#"+p.colour.map(v=>v.toString(16).padStart(2,"0")).join("");return `<path fill="${hex}" stroke="${hex}" fill-rule="evenodd" stroke-linejoin="round" d="${p.d}"/>`;}).join("")}</svg>`;
/** Accepts only the exact shape logoSvg writes, so an uploaded file can never carry scripts, links or styles. */
export function isLogoSvg(text:string) {
  const start=text.indexOf(">")+1;
  if(text.length>MAX_SVG||!head.test(text.slice(0,start))||!text.endsWith("/></svg>"))return false;
  return text.slice(start,-8).split("/>").every(p=>path.test(p));
}
