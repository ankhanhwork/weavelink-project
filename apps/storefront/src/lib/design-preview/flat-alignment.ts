import type {PhotoSet} from "../../../../../packages/domain/design/calibration";
import landmarks from "./flat-landmarks.json" with {type:"json"};

export type Landmarks = [left:number,right:number,top:number,bottom:number,placket?:number];
type Projection = {x:number;y:number;dx:number;dy:number};
type FlatProjection = Projection & {placket?:number};
type ModelProjection = Projection & {join?:{mm:number;y:number;dy:number}};
export type FlatAlignment = Partial<Record<"front"|"back",FlatProjection>>;

/** Coordinate origin is the centre of the top edge of the print surface. */
export function flatAlignment(photos?:PhotoSet):FlatAlignment{
  const result:FlatAlignment={};
  for(const side of ["front","back"] as const){
    const photo=photos?.[side];
    const marks=photo&&(landmarks as Record<string,number[]>)[photo.asset_id];
    if(!photo||!marks)continue;
    const [left,right,top,bottom,placket]=marks,u=photo.frame.u[0],v=photo.frame.v[1];
    if(!(right>left&&bottom>top&&u>0&&v>0))continue;
    result[side]={x:(photo.frame.origin[0]+u/2-left)/(right-left),y:(photo.frame.origin[1]-top)/(bottom-top),
      dx:u/300/(right-left),dy:v/400/(bottom-top),placket:placket===undefined?undefined:(placket-top)/(bottom-top)};
  }
  return result;
}
export function modelProjection(flat:FlatProjection,marks:Landmarks):ModelProjection{
  const [left,right,top,bottom,placket]=marks;
  const x=left+flat.x*(right-left),dx=flat.dx*(right-left);
  if(placket===undefined||flat.placket===undefined)return {x,dx,y:top+flat.y*(bottom-top),dy:flat.dy*(bottom-top)};
  const upper=(placket-top)/flat.placket,lower=(bottom-placket)/(1-flat.placket);
  return {x,dx,y:top+flat.y*upper,dy:flat.dy*upper,
    join:{mm:(flat.placket-flat.y)/flat.dy,y:placket,dy:flat.dy*lower}};
}
export function projectY(p:ModelProjection,mm:number){
  return p.join&&mm>p.join.mm?p.join.y+(mm-p.join.mm)*p.join.dy:p.y+mm*p.dy;
}
export function unprojectY(p:ModelProjection,y:number){
  return p.join&&y>p.join.y?p.join.mm+(y-p.join.y)/p.join.dy:(y-p.y)/p.dy;
}
