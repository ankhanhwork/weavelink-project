import crops from "./showroom-crops.json";
import {spinFor} from "./spin-sets";

// Showroom look (owner request 2026-12-19): garments cut out of their 360° photos by tools/build_showroom_cutouts.mjs.
export const SCENES=["White","Navy","Black"] as const;
export type Scene=typeof SCENES[number];
export const toScene=(value:unknown)=>SCENES.find(s=>s===value);
// shortcut: cut-outs are picked by garment type, as in the design tool; give a product its own set when two products of one type look different.
export function cutout(style:string|null|undefined,colour:string,view:"front"|"side"="front"){const set=spinFor(style,colour);return set?`/images/showroom/${set.replace("-spin-v1/","-")}-${view}.webp`:null;}
export const cropFor=(set:string)=>(crops as unknown as Record<string,[left:number,top:number,size:number,hang:number,edgeLeft:number,edgeRight:number,peak:number]>)[set];
// Shares of the picture: how far the garment starts below its top, how wide it is edge-on, and the move that puts its highest point under the hook.
export function rackFit(style:string|null|undefined,colour:string){const [,,,hang,l,r,peak]=cropFor(spinFor(style,colour)??"")??[0,0,0,0,.3,.7,.5];return {hang,wide:r-l,shift:.5-peak};}
