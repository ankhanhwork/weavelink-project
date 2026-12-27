// Text glyphs such as × sit off-center in their line box; these are centered by geometry.
const paths = {
  close: "M5 5l14 14M19 5L5 19",
  plus: "M12 4v16M4 12h16",
  minus: "M4 12h16",
  prev: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  send: "M4 4l17 8-17 8 4-8zM8 12h13",
  cards: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  list: "M4 6h16M4 12h16M4 18h16",
  expand: "M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7",
  shrink: "M19 11h-6V5M13 11l7-7M5 13h6v6M11 13l-7 7",
  collapse: "M4 4v16M20 12H8M13 7l-5 5 5 5",
  turnLeft: "M4 4v6h6M4.5 10a8 8 0 1 1 .5 6",
  turnRight: "M20 4v6h-6M19.500 10a8 8 0 1 0-.5 6",
};

export function Icon({ name }: { name: keyof typeof paths }) {
  return <svg className="ui-icon" aria-hidden="true" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}
