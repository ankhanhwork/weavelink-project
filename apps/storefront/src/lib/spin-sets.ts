// One folder per product style and colour (frames cut from that colour's turntable video, with their own measurements and angles).
const spinSets:Record<string,{folder:string;colours:string[]}>={
  tee_crew_short:{folder:"tee-spin-v1",colours:["white","black","navy"]},
  polo:{folder:"polo-spin-v1",colours:["white","black","navy"]},
  polo_band:{folder:"polo-band-spin-v1",colours:["white","black","navy"]},
  shirt_office:{folder:"shirt-office-spin-v1",colours:["white","black","navy"]},
  shirt_long:{folder:"shirt-office-spin-v1",colours:["white","black","navy"]},
  jacket_single:{folder:"jacket-single-spin-v1",colours:["white","black","navy"]},
  shirt_short:{folder:"shirt-short-spin-v1",colours:["white","black","navy"]},
  jacket_windbreaker:{folder:"jacket-windbreaker-spin-v1",colours:["white","black","navy"]},
  ppe_top:{folder:"ppe-top-spin-v1",colours:["white","black","navy"]},
  ppe_vest:{folder:"ppe-vest-spin-v1",colours:["white","black","navy"]},
  sport_top:{folder:"sport-top-spin-v1",colours:["white","black","navy"]},
  cap_baseball:{folder:"cap-baseball-spin-v1",colours:["white","black","navy"]},
  apron:{folder:"apron-spin-v1",colours:["white","black","navy"]},
};
export function spinFor(style:string|null|undefined,colour:string){const set=spinSets[style??""],c=colour.toLowerCase();return set?.colours.includes(c)?`${set.folder}/${c}`:null;}
