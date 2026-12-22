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
/** Squared distance to the closest mix of two of the colours: soft edges lie on such a mix, a colour of its own does not. */
function offMix(rgba:Uint8ClampedArray,i:number,colours:Rgb[]) {
  let best=Infinity;
  for(const a of colours)for(const b of colours){
    const v=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],p=[rgba[i]-a[0],rgba[i+1]-a[1],rgba[i+2]-a[2]],long=v[0]**2+v[1]**2+v[2]**2;
    const t=long?Math.min(1,Math.max(0,(p[0]*v[0]+p[1]*v[1]+p[2]*v[2])/long)):0;
    best=Math.min(best,(p[0]-t*v[0])**2+(p[1]-t*v[1])**2+(p[2]-t*v[2])**2);
  }
  return best;
}
/** Colours used only in thin strokes, such as small text, which have no flat area. */
function thinColours(rgba:Uint8ClampedArray,all:number[],flat:Rgb[]) {
  const thin:Rgb[]=[];
  while(flat.length+thin.length<8){
    const known=[...flat,...thin],buckets=new Map<number,{n:number;d:number;sum:Rgb}>();
    for(const i of all){
      const d=offMix(rgba,i,known);if(d<=4900)continue;
      const k=(rgba[i]>>5)<<6|(rgba[i+1]>>5)<<3|rgba[i+2]>>5,b=buckets.get(k)??{n:0,d:0,sum:[0,0,0]};
      b.n++;b.d+=d;b.sum=[b.sum[0]+rgba[i],b.sum[1]+rgba[i+1],b.sum[2]+rgba[i+2]];buckets.set(k,b);
    }
    const best=[...buckets.values()].sort((a,b)=>b.d-a.d)[0];
    if(!best||best.n<Math.max(4,all.length*.001))break;
    thin.push([Math.round(best.sum[0]/best.n),Math.round(best.sum[1]/best.n),Math.round(best.sum[2]/best.n)]);
  }
  return thin;
}
function analyse(rgba:Uint8ClampedArray,width:number) {
  const {all,main}=samples(rgba,width);let flat:ReturnType<typeof flatColours>={colours:[],missed:1};
  for(let count=1;count<=8;count++){flat=flatColours(rgba,main,count);if(flat.missed<.004)return {main,flat,thin:thinColours(rgba,all,flat.colours),fits:true};}
  return {main,flat,thin:[] as Rgb[],fits:false};
}
/** Main colours of the artwork: flat areas first, then colours found only in thin strokes. */
export function mainColours(rgba:Uint8ClampedArray,width:number,count:number):{colours:Rgb[]} {
  const {main,flat,thin}=analyse(rgba,width);
  if(count<=flat.colours.length)return {colours:flatColours(rgba,main,count).colours};
  const extra=thin.slice(0,count-flat.colours.length);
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
