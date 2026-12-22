// MFG-05 vector logos (owner request 2026-12-22): flat colours in, one closed set of SVG paths out.
export type Rgb=[number,number,number];
const distance=(p:Uint8ClampedArray,i:number,c:Rgb)=>(p[i]-c[0])**2+(p[i+1]-c[1])**2+(p[i+2]-c[2])**2;
/** Visible pixels to read colours from: flat areas only, so the soft edges of a blurry image do not become colours of their own. */
function samples(rgba:Uint8ClampedArray,width:number) {
  const step=4*Math.max(1,Math.floor(rgba.length/4/12000)),all:number[]=[],flat:number[]=[];
  const same=(i:number,j:number)=>j<0||j>=rgba.length||(rgba[j+3]>=128&&Math.abs(rgba[i]-rgba[j])+Math.abs(rgba[i+1]-rgba[j+1])+Math.abs(rgba[i+2]-rgba[j+2])<18);
  for(let i=0;i<rgba.length;i+=step)if(rgba[i+3]>=128){all.push(i);if([12,-12,12*width,-12*width].every(d=>same(i,i+d)))flat.push(i);}
  return flat.length>=all.length/5?flat:all;
}
/** Main colours of the artwork (k-means on a sample), and the share of pixels none of them describes (more than 40 away in RGB). */
export function mainColours(rgba:Uint8ClampedArray,width:number,count:number):{colours:Rgb[];missed:number} {
  const sample=samples(rgba,width);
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
/** Fewest colours (1–8) that describe the artwork well; `photo` when even eight do not. */
export function suggestColours(rgba:Uint8ClampedArray,width:number) {
  let missed=1;
  for(let count=1;count<=8;count++){missed=mainColours(rgba,width,count).missed;if(missed<.004)return {count,photo:false};}
  return {count:8,photo:missed>.03};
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
