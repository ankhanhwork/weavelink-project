// Shared by the homepage and the catalog.
/** The seam between two sections: a dashed yellow thread where the two backgrounds meet. By default it sits at the
 *  top of the lower section and fills down to the thread with `color`, the bottom colour of the section above. With
 *  `below` it sits at the bottom of the upper section and fills up to the thread with the top colour of the section
 *  below; use that when the upper section ends in a gradient. With `light` (a pale fill, or a pale photo next to it)
 *  the yellow thread gets a dark cord under it so it still stands out. */
const wave = (flip?: boolean) => flip ? "M0 40 C 200 72, 400 8, 600 40 S 1000 72, 1200 40" : "M0 40 C 200 8, 400 72, 600 40 S 1000 8, 1200 40";
export const Seam = ({ color, flip, below, light }: { color: string; flip?: boolean; below?: boolean; light?: boolean }) => <svg aria-hidden="true" viewBox="0 0 1200 80" preserveAspectRatio="none" className={`pointer-events-none absolute inset-x-0 z-[1] h-20 w-full ${below ? "bottom-0" : "top-0"}`}>
  <path d={`${wave(flip)} ${below ? "V80" : "V0"} H0 Z`} fill={color} />
  {light && <path d={wave(flip)} fill="none" stroke="#06104A" strokeOpacity=".7" strokeWidth="7" strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
  <path d={wave(flip)} fill="none" stroke="#FFF110" strokeWidth="3" strokeDasharray="14 10" strokeLinecap="round" vectorEffect="non-scaling-stroke" className="seam-thread" />
</svg>;
