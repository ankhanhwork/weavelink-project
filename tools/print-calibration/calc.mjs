// Print placement from 4 marks on the garment in a photo (fractions of the image), proportional to that garment:
// the left/right marks span style.C mm (sets size), the print area top sits T/L of the way from the top mark to the
// bottom mark, centred between left and right. Shared by the review page and apply.mjs.
const r = (x) => Math.round(x * 10000) / 10000;
export function place(m, st, W, H) {
  const s = ((m.right[0] - m.left[0]) * W) / st.C; // pixels per mm
  return { s, cx: ((m.left[0] + m.right[0]) / 2) * W, top: m.top[1] * H + (st.T / st.L) * (m.bottom[1] - m.top[1]) * H };
}
// Frame of the 300×400 mm reference box (product_variant_images / subcategory_model_images.print_frame).
export function frameOf(m, st, W, H) {
  const { s, cx, top } = place(m, st, W, H), u = (300 * s) / W, v = (400 * s) / H;
  return { u: [r(u), 0], v: [0, r(v)], origin: [r(cx / W - u / 2), r(top / H)] };
}
// 360° set settings (frames.json) from the marks on its front frame f0.
export function spinOf(m, st, f0, size) {
  const { s, top } = place(m, st, size, size);
  return { chest_mm: Math.round(f0.torso / s), print_top_mm: Math.round((top - f0.top) / s) };
}
