// Owner decision 2026-12-22: an order is refused while an uploaded logo has under 150 dpi at its print size.
export const MIN_PRINT_DPI=150;
export type ImageSize={width:number;height:number};
export type Print={asset_id:string;side:string;width_mm:number;height_mm:number};

// From the pixel and print areas, so a rotated photo or a turned placement reads the same.
export const printDpi=(size:ImageSize,print:{width_mm:number;height_mm:number})=>Math.round(Math.sqrt(size.width*size.height/(print.width_mm*print.height_mm))*25.4);
/** The lowest dpi over every place one logo is printed. */
export const logoDpi=(size:ImageSize,prints:Print[])=>Math.min(...prints.map(p=>printDpi(size,p)));
/** Pixels across needed for the largest print of this logo, at the logo's own shape. */
export const neededWidth=(size:ImageSize,prints:Print[])=>Math.ceil(size.width*MIN_PRINT_DPI/logoDpi(size,prints));
/** A replacement file keeps the print's place and size, so it must have the same shape (either orientation, 5%). */
export const sameShape=(a:ImageSize,b:ImageSize)=>{const r=(s:ImageSize)=>Math.max(s.width,s.height)/Math.min(s.width,s.height);return Math.abs(r(a)/r(b)-1)<=.05;};

/** Pixel size from the header of a PNG, JPEG or WebP file. */
export function imageSize(b:Uint8Array):ImageSize|null{
  const be=(i:number,n:number)=>b.slice(i,i+n).reduce((v,x)=>v*256+x,0),le=(i:number,n:number)=>b.slice(i,i+n).reduceRight((v,x)=>v*256+x,0),tag=(i:number)=>String.fromCharCode(...b.slice(i,i+4));
  if(b.length<30)return null;
  if(tag(1).startsWith("PNG"))return {width:be(16,4),height:be(20,4)};
  if(tag(0)==="RIFF"&&tag(8)==="WEBP"){
    const kind=tag(12);
    if(kind==="VP8X")return {width:le(24,3)+1,height:le(27,3)+1};
    if(kind==="VP8 ")return {width:le(26,2)&0x3fff,height:le(28,2)&0x3fff};
    if(kind==="VP8L"){const v=le(21,4);return {width:(v&0x3fff)+1,height:((v>>>14)&0x3fff)+1};}
    return null;
  }
  if(b[0]===0xff&&b[1]===0xd8)for(let i=2;i+9<b.length;){
    if(b[i]!==0xff){i++;continue;}
    const marker=b[i+1];
    if(marker>=0xc0&&marker<=0xcf&&![0xc4,0xc8,0xcc].includes(marker))return {width:be(i+7,2),height:be(i+5,2)};
    i+=marker===0x01||marker>=0xd0&&marker<=0xd9?2:2+be(i+2,2);
  }
  return null;
}
