"use client";
import {Icon} from "@weavelink/auth/icon";
import {useEffect,useRef,useState} from "react";
import type {PointerEvent} from "react";
import * as THREE from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {DecalGeometry} from "three/addons/geometries/DecalGeometry.js";
import {RoomEnvironment} from "three/addons/environments/RoomEnvironment.js";
import {mergeGeometries,mergeVertices} from "three/addons/utils/BufferGeometryUtils.js";
import {colors as garmentHex} from "../../../../../../packages/domain/design/calibration";
import {poloSleeve,type SleeveSide} from "../../../../../../packages/domain/design/model";
import {placementCorners} from "../../../../../../packages/domain/design/shapes";
import {modelProjection,projectY,unprojectY,type FlatAlignment,type Landmarks} from "../../../lib/design-preview/flat-alignment";
import {Spinner} from "./spinner";
import {Info} from "./info";

// Owner decision 2026-12-21: a style with a real 3D model (public/design-templates/<folder>/model.json + .glb, made with
// prototypes/mockup-3d/hy3d) is shown from the model instead of the turntable photos. Collar and cuffs are their own
// meshes, so part colours follow the real parts, and prints are decals pressed onto the cloth, so they never float.
type Asset={image:ImageBitmap;x:number;y:number;w:number;h:number;side:string;rot?:number};
type Surface={front?:{w:number;h:number};back?:{w:number;h:number};sleeve?:{w:number;h:number}};
type Area={top:number[];u:number[];v:number[];dir:number[];depth:number;landmarks?:Landmarks};
export type ModelSpec={model:string;mm_per_unit:number;parts:{collar:string[];cuffs:string[]};areas:Partial<Record<"front"|"back"|"leftsleeve"|"rightsleeve",Area>>;reflective_bands?:[number,number][]};
type Trims={collar?:string;cuffs?:string};
export type ModelLook={colour:string;material?:string;assets:Asset[];surface:Surface;trims?:Trims;alignment?:FlatAlignment};
type Rect={x:number;y:number;w:number;h:number};

const specs=new Map<string,Promise<ModelSpec|null>>();
/** model.json of a spin set's style folder, or null when the style has no 3D model yet. */
export function loadModelSpec(colour:string){const folder=colour.split("/")[0];let p=specs.get(folder);
  if(!p){p=fetch(`/design-templates/${folder}/model.json`).then(r=>r.ok?r.json():null).then(j=>j?{...j,model:`/design-templates/${folder}/${j.model}`}:null).catch(()=>null);specs.set(folder,p);}
  return p;}

// One shared WebGL renderer draws every view (live view, thumbnails, PDF) and each view copies the pixels to its own
// 2D canvas: browsers allow only a handful of WebGL contexts per page.
type Stage={renderer:THREE.WebGLRenderer;scene:THREE.Scene;camera:THREE.PerspectiveCamera;flatCameras:Record<"front"|"back",THREE.PerspectiveCamera>;sun:THREE.DirectionalLight;fill:THREE.DirectionalLight;
  body:THREE.Mesh;cuffs:THREE.Mesh[];parts:Record<"body"|"collar"|"cuffs",THREE.MeshPhysicalMaterial>;centre:THREE.Vector3;radius:number;decals:THREE.Mesh[];key:string;textures:WeakMap<ImageBitmap,THREE.CanvasTexture>};
const stages=new Map<string,Promise<Stage>>();
function knit(){
  const c=document.createElement("canvas");c.width=c.height=256;const x=c.getContext("2d")!,d=x.createImageData(256,256);
  for(let j=0;j<256;j++)for(let i=0;i<256;i++){const v=128+50*Math.sin(i*Math.PI/2)*Math.sin(j*Math.PI/4+(i%8<4?0:Math.PI/2))+((i*7919+j*104729)%97/97-.5)*40,q=(j*256+i)*4;d.data[q]=d.data[q+1]=d.data[q+2]=v;d.data[q+3]=255;}
  x.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(60,60);return t;
}
let modelRenderer:{renderer:THREE.WebGLRenderer;environment:THREE.Texture}|undefined;
function renderResources(){
  if(modelRenderer)return modelRenderer;
  const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.setPixelRatio(1);
  const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();
  const environment=pmrem.fromScene(room,0.04).texture;
  room.dispose();pmrem.dispose();
  modelRenderer={renderer,environment};
  return modelRenderer;
}
function stage(spec:ModelSpec){
  let p=stages.get(spec.model);
  if(!p){p=new GLTFLoader().loadAsync(spec.model).then(g=>{
    const {renderer,environment}=renderResources();
    const scene=new THREE.Scene();scene.environment=environment;scene.environmentIntensity=0.42;
    const sun=new THREE.DirectionalLight(0xffffff,1.25),fill=new THREE.DirectionalLight(0xffffff,0.3);scene.add(sun,fill);
    const bump=knit(),fabric=()=>new THREE.MeshPhysicalMaterial({roughness:0.92,sheen:0.15,sheenRoughness:0.85,bumpMap:bump,bumpScale:0.8,side:THREE.DoubleSide});
    const parts={body:fabric(),collar:fabric(),cuffs:fabric()},cuffs:THREE.Mesh[]=[];let body:THREE.Mesh|null=null;
    if(spec.reflective_bands?.length){
      const bands=spec.reflective_bands.map(([low,high],index)=>{
        const pocketMask=index===1?" && (!front || abs(vestPoint.x) < 0.11 || abs(vestPoint.x) > 0.28)":"";
        return `(vestPoint.y >= ${low.toFixed(4)} && vestPoint.y <= ${high.toFixed(4)}${pocketMask})`;
      }).join(" || ");
      parts.body.onBeforeCompile=shader=>{
        shader.vertexShader="varying vec3 vestPoint;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvestPoint = position;");
        shader.fragmentShader="varying vec3 vestPoint;\n"+shader.fragmentShader.replace("#include <color_fragment>",`
          #include <color_fragment>
          bool front = vestPoint.z > 0.0;
          if ((${bands}) && (!front || abs(vestPoint.x) > 0.023)) {
            diffuseColor.rgb = vec3(0.56, 0.58, 0.61);
          }
        `);
      };
      parts.body.customProgramCacheKey=()=>bands;
    }
    g.scene.traverse(o=>{if(!(o instanceof THREE.Mesh))return;
      // the parted model is saved without shared vertices: merge them so the cloth shades smoothly
      o.geometry.deleteAttribute("normal");o.geometry=mergeVertices(o.geometry,1e-5);o.geometry.computeVertexNormals();
      o.material=spec.parts.collar.includes(o.name)?parts.collar:spec.parts.cuffs.includes(o.name)?parts.cuffs:parts.body;
      if(o.name==="body")body=o;
      if(o.material===parts.cuffs)cuffs.push(o);
    });
    if(!body)throw new Error("The 3D model has no body part.");
    scene.add(g.scene);scene.updateMatrixWorld(true);
    const box=new THREE.Box3().setFromObject(g.scene),centre=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
    const camera=new THREE.PerspectiveCamera(30,1,0.01,100),radius=Math.max(size.x,size.y,size.z)/2;
    const flatCameras={front:camera.clone(),back:camera.clone()};
    aimCamera(flatCameras.front,centre,radius,0,1);
    aimCamera(flatCameras.back,centre,radius,180,1);
    return {renderer,scene,camera,flatCameras,sun,fill,body,cuffs,parts,centre,radius,decals:[],key:"",textures:new WeakMap()} as Stage;
  });p.catch(()=>stages.delete(spec.model));stages.set(spec.model,p);}
  return p;
}
const vec=(a:number[])=>new THREE.Vector3(a[0],a[1],a[2]);
const areaOf=(side:string)=>side as "front"|"back"|"leftsleeve"|"rightsleeve";
const sizeOf=(s:Surface,side:string)=>side==="front"?s.front:side==="back"?s.back:s.sleeve;
const sleeveOffset=(side:string)=>side.endsWith("sleeve")?poloSleeve.top_mm:0;
const printMeshes=(st:Stage,side:string)=>side.endsWith("sleeve")?[st.body,...st.cuffs.filter(mesh=>mesh.name===`cuff_${side.startsWith("left")?"left":"right"}`)]:[st.body];
/** A point in an area (mm from its top-left) on the projection plane in model space. */
function planePoint(spec:ModelSpec,area:Area,W:number,xmm:number,ymm:number){const k=1/spec.mm_per_unit;return vec(area.top).addScaledVector(vec(area.u),(xmm-W/2)*k).addScaledVector(vec(area.v),ymm*k);}
function texture(st:Stage,img:ImageBitmap){
  let t=st.textures.get(img);if(t)return t;
  // An ImageBitmap cannot be flipped by WebGL: draw it on a canvas first.
  const c=document.createElement("canvas"),k=Math.min(1,1024/Math.max(img.width,img.height));c.width=Math.max(1,Math.round(img.width*k));c.height=Math.max(1,Math.round(img.height*k));
  c.getContext("2d")!.drawImage(img,0,0,c.width,c.height);t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;st.textures.set(img,t);return t;
}
const ray=new THREE.Raycaster();
function alignedPlane(st:Stage,area:Area,side:string,alignment?:FlatAlignment){
  if(side!=="front"&&side!=="back")return null;
  const flat=alignment?.[side];
  if(!flat||!area.landmarks)return null;
  return {camera:st.flatCameras[side],projection:modelProjection(flat,area.landmarks)};
}
function artworkScale(p:ReturnType<typeof modelProjection>,a:Asset){
  // Align the position to the garment landmarks while preserving the uploaded artwork's aspect ratio.
  return Math.sqrt(p.dx*(projectY(p,a.y+a.h)-projectY(p,a.y))/a.h);
}
function printRay(spec:ModelSpec,area:Area,side:string,width:number,x:number,y:number,aligned:ReturnType<typeof alignedPlane>){
  if(aligned){
    const {projection:p,camera}=aligned;
    ray.setFromCamera(new THREE.Vector2(2*(p.x+(x-width/2)*p.dx)-1,1-2*projectY(p,y)),camera);
  }else{
    ray.set(planePoint(spec,area,width,x,y+sleeveOffset(side)),vec(area.dir).normalize());
  }
}
function decals(st:Stage,spec:ModelSpec,look:ModelLook){
  const key=JSON.stringify([look.assets.map(a=>[a.x,a.y,a.w,a.h,a.side,a.rot??0,a.image.width,a.image.height]),look.surface,look.alignment]);
  const same=st.key===key&&st.decals.length===look.assets.length&&st.decals.every((d,i)=>(d.userData.image as ImageBitmap)===look.assets[i].image);
  if(same)return;
  for(const d of st.decals){st.scene.remove(d);d.geometry.dispose();(d.material as THREE.Material).dispose();}
  st.decals=[];st.key=key;
  for(const a of look.assets){const area=spec.areas[areaOf(a.side)],size=sizeOf(look.surface,a.side);
    const mesh=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({map:texture(st,a.image),toneMapped:false,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}));
    mesh.userData.image=a.image;mesh.renderOrder=1;st.decals.push(mesh);
    if(!area||!size)continue;
    const aligned=alignedPlane(st,area,a.side,look.alignment),targets=printMeshes(st,a.side);
    printRay(spec,area,a.side,size.w,a.x+a.w/2,a.y+a.h/2,aligned);
    const hit=ray.intersectObjects(targets)[0];if(!hit)continue;
    // Orientation: x = right, y = up on the area as the customer sees that side, z = out of the cloth.
    const ux=vec(area.u).normalize(),zz=vec(area.dir).normalize().negate(),uy=new THREE.Vector3().crossVectors(zz,ux).normalize(),ux2=new THREE.Vector3().crossVectors(uy,zz);
    const m=new THREE.Matrix4().makeBasis(ux2,uy,zz),e=new THREE.Euler().setFromRotationMatrix(m);
    const o=new THREE.Object3D();o.rotation.copy(e);o.rotateZ(-THREE.MathUtils.degToRad(a.rot??0));
    const size3d=new THREE.Vector3(a.w/spec.mm_per_unit,a.h/spec.mm_per_unit,area.depth);
    if(aligned){
      const {camera,projection}=aligned,depth=-hit.point.clone().applyMatrix4(camera.matrixWorldInverse).z;
      const scale=2*depth*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*artworkScale(projection,a);
      size3d.x=a.w*scale;
      size3d.y=a.h*scale;
    }
    const pieces=targets.flatMap(target=>{
      const piece=new DecalGeometry(target,hit.point,o.rotation,size3d);
      const normals=piece.getAttribute("normal");
      const indices:number[]=[];
      // A thin shell can put both sides inside the projection box. Only ink the outward-facing triangles.
      if(normals){
        const facing=(i:number)=>normals.getX(i)*zz.x+normals.getY(i)*zz.y+normals.getZ(i)*zz.z;
        for(let i=0;i<normals.count;i+=3){
          if(facing(i)+facing(i+1)+facing(i+2)>0.05)indices.push(i,i+1,i+2);
        }
      }
      if(indices.length){piece.setIndex(indices);return [piece];}
      piece.dispose();
      return [];
    });
    if(!pieces.length)continue;
    const geometry=pieces.length===1?pieces[0]:mergeGeometries(pieces);
    if(pieces.length>1)pieces.forEach(piece=>piece.dispose());
    if(!geometry)continue;
    mesh.geometry.dispose();mesh.geometry=geometry;st.scene.add(mesh);
  }
}
function aimCamera(camera:THREE.PerspectiveCamera,centre:THREE.Vector3,radius:number,angle:number,aspect:number){
  const a=THREE.MathUtils.degToRad(angle),d=radius/Math.tan(THREE.MathUtils.degToRad(15))*1.12;
  camera.aspect=aspect;camera.updateProjectionMatrix();
  camera.position.set(centre.x-Math.sin(a)*d,centre.y,centre.z+Math.cos(a)*d);
  camera.lookAt(centre);camera.updateMatrixWorld();
}
/** Camera for a turn angle in degrees: 0 front, 90 the wearer's right side, 180 back. */
function aim(st:Stage,angle:number,aspect:number){
  aimCamera(st.camera,st.centre,st.radius,angle,aspect);
  // lights travel with the camera so front, back and sides are lit alike
  st.sun.position.copy(st.camera.position).add(new THREE.Vector3(2,3,0).applyQuaternion(st.camera.quaternion));
  st.fill.position.copy(st.camera.position).add(new THREE.Vector3(-3,0,0).applyQuaternion(st.camera.quaternion));
}
const hexOf=(colour:string)=>{const name=colour.split("/").pop()??"";return garmentHex[name.charAt(0).toUpperCase()+name.slice(1)]??"#f4f4f2";};
function dress(st:Stage,look:ModelLook){
  const body=hexOf(look.colour),polo=look.colour.startsWith("polo-spin-v1/");
  for(const [part,hex] of [["body",body],["collar",look.trims?.collar??body],["cuffs",look.trims?.cuffs??body]] as const){
    // Match the mid-tones of the calibrated Flat photos under the turntable lights.
    const white=hex===garmentHex.White;
    const calibrated=hex===garmentHex.Navy?(polo?"#303e49":"#34404f"):hex===garmentHex.Black&&polo?"#282828":hex;
    const fabric=st.parts[part];
    fabric.color.set(calibrated).multiplyScalar(white?(polo?1.37:1.17):1);
    fabric.sheenColor.set(calibrated);
  }
}
export async function prepareModel(spec:ModelSpec){await stage(spec);}

/** Draws the garment at a turn angle onto a 2D canvas (live view, thumbnails and the approval PDF). */
export async function renderModel(canvas:HTMLCanvasElement,spec:ModelSpec,angle:number,look:ModelLook){
  const st=await stage(spec);dress(st,look);decals(st,spec,look);
  const w=canvas.width,h=canvas.height;st.renderer.setSize(w,h,false);aim(st,angle,w/h);st.renderer.render(st.scene,st.camera);
  const x=canvas.getContext("2d")!;x.clearRect(0,0,w,h);x.drawImage(st.renderer.domElement,0,0,w,h);
  return st;
}

export async function sleeveBackground(colour:string,side:SleeveSide,trims:Trims){
  const spec=await loadModelSpec(colour),area=spec?.areas[areaOf(side.toLowerCase())];
  if(!spec||!area)throw new Error("Sleeve preview unavailable.");
  const st=await stage(spec),padding=20,{width_mm:w,height_mm:h,top_mm}=poloSleeve,scale=spec.mm_per_unit;
  const width=w+2*padding,height=h+2*padding,halfW=width/(2*scale),halfH=height/(2*scale);
  const camera=new THREE.OrthographicCamera(-halfW,halfW,halfH,-halfH,.01,5);
  const origin=planePoint(spec,area,w,w/2,h/2+top_mm),dir=vec(area.dir).normalize();
  camera.up.copy(vec(area.v).negate().normalize());
  camera.position.copy(origin);camera.lookAt(origin.clone().add(dir));
  const sign=side==="LeftSleeve"?1:-1;
  dress(st,{colour,trims,assets:[],surface:{}});
  decals(st,spec,{colour,assets:[],surface:{}});
  st.sun.position.copy(camera.position).add(new THREE.Vector3(sign,.8,1));
  st.fill.position.copy(camera.position).add(new THREE.Vector3(sign,.5,-1));
  st.renderer.setSize(width*2,height*2,false);
  // Cut the torso behind the sleeve so that only the working surface and its cuff are shown.
  st.renderer.clippingPlanes=[new THREE.Plane(new THREE.Vector3(sign,0,0),-.245)];
  try{
    st.renderer.render(st.scene,camera);
    return {url:st.renderer.domElement.toDataURL("image/png"),x:-padding,y:-padding,width,height};
  }finally{st.renderer.clippingPlanes=[];}
}

/** The 360° view from the model, with the same controls as the photo turntable. */
export function ModelView({spec,colour="",assets,surface,material="",fixed,thumb=false,selected,locked,playing=false,onStop,onEdit,trims,alignment,turnTo}:{turnTo?:{deg:number};spec:ModelSpec;trims?:Trims;alignment?:FlatAlignment;fixed?:number;playing?:boolean;onStop?:()=>void;thumb?:boolean;colour?:string;material?:string;assets:Asset[];surface:Surface;selected?:number;locked?:boolean[];onEdit?:(index:number,rect:Rect,resize:boolean,shift:boolean)=>void}){
  const canvas=useRef<HTMLCanvasElement>(null),[deg,setDegState]=useState(0),[ready,setReady]=useState(false),[error,setError]=useState("");
  const drag=useRef<{x:number;deg:number}|null>(null),edit=useRef<{i:number;start:Rect;from:{x:number;y:number};resize:boolean}|null>(null),corner=useRef<{x:number;y:number}|null>(null);
  const angle=fixed??deg%360,size=thumb?240:720;
  // A view button turns the 360° view to its angle; turning by hand carries on from there.
  useEffect(()=>{if(turnTo)setDegState(turnTo.deg);},[turnTo]);
  useEffect(()=>{let on=true;stage(spec).then(()=>{if(on)setReady(true);}).catch(e=>{if(on)setError(e instanceof Error?e.message:"The 3D model failed to load.");});return()=>{on=false;};},[spec]);
  useEffect(()=>{const c=canvas.current;if(!c||!ready)return;let on=true;
    void renderModel(c,spec,angle,{colour,material,assets,surface,trims,alignment}).then(st=>{if(!on)return;corner.current=null;
      const i=onEdit&&fixed===undefined?selected:undefined,a=i!==undefined&&i>=0?assets[i]:undefined,area=a&&spec.areas[areaOf(a.side)],sz=a&&sizeOf(surface,a.side);
      if(!a||!area||!sz)return;
      aim(st,angle,c.width/c.height);  // other views may have moved the shared camera since this one was drawn
      if(st.camera.getWorldDirection(new THREE.Vector3()).dot(vec(area.dir).normalize())<0.25)return;  // that side is turned away
      // outline of the selected print and its resize handle, projected from the area plane
      const aligned=alignedPlane(st,area,a.side,alignment);
      const scale=aligned?artworkScale(aligned.projection,a):0,cx=a.x+a.w/2,cy=a.y+a.h/2;
      const pts=placementCorners({x_mm:a.x,y_mm:a.y,width_mm:a.w,height_mm:a.h,rotation_deg:a.rot}).map(([u,v])=>{
        if(aligned){
          const p=aligned.projection;
          u=cx+(u-cx)*scale/p.dx;
          v=unprojectY(p,projectY(p,cy)+(v-cy)*scale);
        }
        printRay(spec,area,a.side,sz.w,u,v,aligned);
        const h=ray.intersectObjects(printMeshes(st,a.side))[0];
        const p=planePoint(spec,area,sz.w,u,v+sleeveOffset(a.side));
        const q=(h?h.point:p).clone().project(st.camera);return {x:(q.x+1)/2*c.width,y:(1-q.y)/2*c.height};});
      const x=c.getContext("2d")!;x.save();x.strokeStyle="#2563eb";x.lineWidth=1.5;x.setLineDash([5,4]);x.beginPath();pts.forEach((p,k)=>k?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y));x.closePath();x.stroke();
      x.setLineDash([]);x.fillStyle="#2563eb";x.fillRect(pts[2].x-5,pts[2].y-5,10,10);x.restore();corner.current=pts[2];});
    return()=>{on=false;};
  },[ready,spec,angle,colour,material,assets,surface,trims,alignment,selected,onEdit,fixed]);
  // Autoplay: a full turn in about 6.5 s, as with the photos.
  useEffect(()=>{if(!playing||fixed!==undefined)return;const t=setInterval(()=>setDegState(d=>d>=360?5:d+5),90);return()=>clearInterval(t);},[playing,fixed]);
  const wrap=(d:number)=>{const w=((d%360)+360)%360;return w===0&&d>0?360:w;};
  const setDeg=(d:number)=>{onStop?.();setDegState(Math.min(360,Math.max(0,Math.round(d))));};
  const turn=(n:number)=>{onStop?.();setDegState(d=>wrap(d-n*5));};
  const point=(e:PointerEvent<HTMLCanvasElement>)=>{const r=e.currentTarget.getBoundingClientRect(),k=size/r.width;return {x:(e.clientX-r.left)*k,y:(e.clientY-r.top)*k};};
  // Convert a point on the cloth back to the same placement coordinates used to project it.
  async function areaPoint(p:{x:number;y:number},a:Asset){const st=await stage(spec),area=spec.areas[areaOf(a.side)],sz=sizeOf(surface,a.side);if(!area||!sz)return null;
    aim(st,angle,1);ray.setFromCamera(new THREE.Vector2(p.x/size*2-1,1-p.y/size*2),st.camera);const h=ray.intersectObjects(printMeshes(st,a.side))[0];if(!h)return null;
    const aligned=alignedPlane(st,area,a.side,alignment);
    if(aligned){
      const {camera,projection:p}=aligned,q=h.point.clone().project(camera);
      return {x:((q.x+1)/2-p.x)/p.dx+sz.w/2,y:unprojectY(p,(1-q.y)/2)};
    }
    const d=h.point.clone().sub(vec(area.top));return {x:d.dot(vec(area.u).normalize())*spec.mm_per_unit+sz.w/2,y:d.dot(vec(area.v).normalize())*spec.mm_per_unit-sleeveOffset(a.side)};}
  async function grab(e:PointerEvent<HTMLCanvasElement>){
    if(!onEdit)return false;const p=point(e),st=await stage(spec);aim(st,angle,1);
    ray.setFromCamera(new THREE.Vector2(p.x/size*2-1,1-p.y/size*2),st.camera);
    const c=corner.current,onCorner=c&&selected!==undefined&&selected>=0&&!locked?.[selected]&&Math.hypot(p.x-c.x,p.y-c.y)<14;
    const hit=onCorner?null:ray.intersectObjects(st.decals.filter((_,i)=>!locked?.[i]))[0],i=onCorner?selected!:hit?st.decals.indexOf(hit.object as THREE.Mesh):-1;
    if(i<0)return false;const a=assets[i],from=await areaPoint(p,a);if(!from)return false;
    edit.current={i,start:{x:a.x,y:a.y,w:a.w,h:a.h},from,resize:!!onCorner};onEdit(i,edit.current.start,false,false);return true;
  }
  async function move(e:PointerEvent<HTMLCanvasElement>){
    const g=edit.current;if(g&&onEdit){const q=await areaPoint(point(e),assets[g.i]);if(!q||edit.current!==g)return;const dx=q.x-g.from.x,dy=q.y-g.from.y;
      onEdit(g.i,g.resize?{...g.start,w:Math.max(1,g.start.w+dx),h:Math.max(1,g.start.h+dy)}:{...g.start,x:g.start.x+dx,y:g.start.y+dy},g.resize,e.shiftKey);return;}
    const d=drag.current;if(!d)return;const r=e.currentTarget.getBoundingClientRect();setDegState(wrap(d.deg+Math.round((e.clientX-d.x)/(r.width/360)*0.9)));
  }
  if(error)return <p role="alert">{error}</p>;
  if(!ready)return <div className="dt-loading"><Spinner label="Loading 3D model"/></div>;
  if(fixed!==undefined)return <canvas ref={canvas} width={size} height={size} className={`design-photo${thumb?"":" spin-still"}`} role="img" aria-label={`3D view at ${fixed} degrees`}/>;
  return <div className="spin-view">
    <canvas ref={canvas} width={size} height={size} className="design-photo spin-canvas" role="img" tabIndex={0} aria-label={`360 degree view, ${deg} degrees. Drag or use the arrow keys to turn.`}
      onPointerDown={e=>{const c=e.currentTarget,id=e.pointerId,x=e.clientX;c.setPointerCapture(id);onStop?.();drag.current={x,deg};void grab(e).then(ok=>{if(ok)drag.current=null;});}}
      onPointerMove={e=>void move(e)} onPointerUp={()=>{drag.current=null;edit.current=null;}} onPointerCancel={()=>{drag.current=null;edit.current=null;}}
      onKeyDown={e=>{if(e.key==="ArrowLeft"){e.preventDefault();turn(1);}if(e.key==="ArrowRight"){e.preventDefault();turn(-1);}}}/>
    <div className="spin-dial" aria-label="Turn">
      <button type="button" className="spin-step" aria-label="Turn 15° anticlockwise" onClick={()=>turn(3)}><Icon name="minus" /></button>
      <div className="spin-track"><input type="range" min={0} max={360} step={5} value={deg} style={{["--pct" as string]:`${deg/3.6}%`}} aria-label="Turn angle" aria-valuetext={`${deg} degrees`} onChange={e=>setDeg(e.target.valueAsNumber)}/>
        <div className="spin-ticks">{([[0,"Front"],[90,"Right"],[180,"Back"],[270,"Left"],[360,"Front"]] as const).map(([d,name])=><button key={d} type="button" aria-pressed={deg===d} aria-label={`Turn to ${name.toLowerCase()} (${d}°)`} onClick={()=>setDeg(d)}>{name}</button>)}</div></div>
      <button type="button" className="spin-step" aria-label="Turn 15° clockwise" onClick={()=>turn(-3)}><Icon name="plus" /></button>
      <Info align="end">{onEdit?"Drag the shirt or the slider to turn it. Unlock an artwork on the right to drag it on the shirt, or its corner to resize it.":"Drag the shirt or the slider to turn it. Appearance only."}</Info>
      <label className="spin-deg"><input type="number" min={0} max={360} step={5} value={deg} aria-label="Angle in degrees" onChange={e=>{if(Number.isFinite(e.target.valueAsNumber))setDeg(e.target.valueAsNumber);}}/>°</label>
    </div>
  </div>;
}
