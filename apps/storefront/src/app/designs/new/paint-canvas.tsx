"use client";
import {useEffect,useRef,type PointerEvent} from "react";
export type Box={x:number;y:number;width:number;height:number};
export type Brush={size:number;style:string|CanvasPattern;erase?:boolean};
/** Shows `picture` and lets the customer paint straight onto `target` (the picture itself, or a layer drawn over it), or drag a box when `onSelect` is given. */
export function PaintCanvas({picture,target,brush,label,onPaint,onStart,area,onSelect}:{picture:HTMLCanvasElement;target:HTMLCanvasElement;brush:Brush|null;label:string;onPaint?:()=>void;onStart?:()=>void;area?:Box|null;onSelect?:(box:Box,done:boolean)=>void}){
  const view=useRef<HTMLCanvasElement>(null),last=useRef<{x:number;y:number}|null>(null),corner=useRef<{x:number;y:number}|null>(null);
  const draw=()=>{
    const c=view.current?.getContext("2d");if(!c)return;
    c.clearRect(0,0,c.canvas.width,c.canvas.height);c.drawImage(picture,0,0,c.canvas.width,c.canvas.height);
    if(target!==picture){c.globalAlpha=.5;c.drawImage(target,0,0,c.canvas.width,c.canvas.height);c.globalAlpha=1;}
    if(area){
      const k=c.canvas.width/picture.width,b=[area.x*k,area.y*k,area.width*k,area.height*k] as const;
      c.save();c.fillStyle="#10234a80";c.beginPath();c.rect(0,0,c.canvas.width,c.canvas.height);c.rect(...b);c.fill("evenodd");c.lineWidth=3;c.strokeStyle="#fff";c.strokeRect(...b);c.setLineDash([10,8]);c.strokeStyle="#10234a";c.strokeRect(...b);c.restore();
    }
  };
  const scale=900/Math.max(picture.width,picture.height);
  useEffect(draw);
  function stroke(e:PointerEvent<HTMLCanvasElement>){
    const box=e.currentTarget.getBoundingClientRect(),c=target.getContext("2d");if(!brush||!c||!box.width)return;
    const k=target.width/box.width,x=(e.clientX-box.left)*k,y=(e.clientY-box.top)*k,from=last.current??{x,y};last.current={x,y};
    c.save();c.lineCap="round";c.lineJoin="round";c.lineWidth=brush.size*k;c.strokeStyle=brush.style;c.globalCompositeOperation=brush.erase?"destination-out":"source-over";
    c.beginPath();c.moveTo(from.x,from.y);c.lineTo(x,y+.01);c.stroke();c.restore();draw();
  }
  /** Whole picture pixels between the first corner and the pointer, kept inside the picture. */
  function drag(e:PointerEvent<HTMLCanvasElement>,done=false){
    const r=e.currentTarget.getBoundingClientRect();if(!r.width)return;
    const at=(v:number,max:number)=>Math.max(0,Math.min(max,Math.round(v))),x=at((e.clientX-r.left)*picture.width/r.width,picture.width),y=at((e.clientY-r.top)*picture.height/r.height,picture.height),from=corner.current??={x,y};
    onSelect?.({x:Math.min(x,from.x),y:Math.min(y,from.y),width:Math.abs(x-from.x),height:Math.abs(y-from.y)},done);
  }
  const lift=(e:PointerEvent<HTMLCanvasElement>)=>{if(corner.current){drag(e,true);corner.current=null;}if(last.current){last.current=null;onPaint?.();}};
  return <canvas ref={view} role="img" aria-label={label} className={brush||onSelect?"is-paintable":undefined} width={Math.max(1,Math.round(picture.width*scale))} height={Math.max(1,Math.round(picture.height*scale))}
    onPointerDown={e=>{if((!brush&&!onSelect)||e.button)return;e.currentTarget.setPointerCapture(e.pointerId);if(onSelect){corner.current=null;drag(e);return;}onStart?.();last.current=null;stroke(e);}} onPointerMove={e=>{if(corner.current)drag(e);else if(last.current)stroke(e);}}
    onPointerUp={lift} onPointerCancel={lift}/>;
}
