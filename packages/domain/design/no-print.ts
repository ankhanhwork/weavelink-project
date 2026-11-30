// Owner decision 2026-11-28: artwork may not cover buttons, zips or pockets. Zones are millimetres in the
// front print area (top-left origin, viewer's left = x 0); x is written for a 406 mm wide area and is moved
// with the garment's centre line when the area is wider, so the print area can cover the whole body.
// shortcut: zones are per catalogue style from the product photos, not per size; move them into product
// data (Staff editor) when a style gets a variant with a different placket or pockets.
export type Zone = {label:string;x_mm:number;y_mm:number;width_mm:number;height_mm:number};
const placket=(length:number):Zone=>({label:"Button placket",x_mm:186,y_mm:0,width_mm:34,height_mm:length});
const zip:Zone={label:"Zip",x_mm:188,y_mm:0,width_mm:30,height_mm:508};
const front:Record<string,Zone[]>={
  polo:[placket(70)],
  polo_band:[placket(70)],
  shirt_office:[placket(508)],
  shirt_long:[placket(508)],
  shirt_short:[placket(508)],
  shirt_contrast:[placket(508)],
  jacket_single:[zip,{label:"Pocket",x_mm:20,y_mm:330,width_mm:110,height_mm:150},{label:"Pocket",x_mm:276,y_mm:330,width_mm:110,height_mm:150}],
  jacket_windbreaker:[zip],
  ppe_top:[placket(508),{label:"Chest pocket",x_mm:40,y_mm:10,width_mm:120,height_mm:150},{label:"Chest pocket",x_mm:246,y_mm:10,width_mm:120,height_mm:150}],
  ppe_vest:[{...zip,height_mm:400}],
};
export function noPrintZones(style:string|null|undefined,side:"Front"|"Back",areaWidth=406,areaHeight=508):Zone[]{
  // full-length plackets and zips (written as 508 mm) run to the bottom of a taller area
  return side==="Front"?(front[style??""]??[]).map(z=>({...z,x_mm:z.x_mm+(areaWidth-406)/2,height_mm:z.height_mm>=508?areaHeight:z.height_mm})):[];
}
export function blockedBy(p:{side:"Front"|"Back";x_mm:number;y_mm:number;width_mm:number;height_mm:number},style:string|null|undefined,areaWidth=406,areaHeight=508){
  return noPrintZones(style,p.side,areaWidth,areaHeight).find(z=>p.x_mm<z.x_mm+z.width_mm&&z.x_mm<p.x_mm+p.width_mm&&p.y_mm<z.y_mm+z.height_mm&&z.y_mm<p.y_mm+p.height_mm)??null;
}
