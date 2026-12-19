import crops from "./showroom-crops.json";
import {spinFor} from "./spin-sets";

// Showroom look (owner request 2026-12-19): garments cut out of their 360° photos by tools/build_showroom_cutouts.mjs.
export const SCENES=["White","Navy","Black"] as const;
export type Scene=typeof SCENES[number];
export const toScene=(value:unknown)=>SCENES.find(s=>s===value);
// shortcut: cut-outs are picked by garment type, as in the design tool; give a product its own set when two products of one type look different.
export function cutout(style:string|null|undefined,colour:string){const set=spinFor(style,colour);return set?`/images/showroom/${set.replace("-spin-v1/","-")}-front.webp`:null;}
export const cropFor=(set:string)=>(crops as unknown as Record<string,[left:number,top:number,size:number,hang:number]>)[set];
// How far (share of the picture) the garment starts below the top of its cut-out.
export const hangOffset=(style:string|null|undefined,colour:string)=>cropFor(spinFor(style,colour)??"")?.[3]??0;
