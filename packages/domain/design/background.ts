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
