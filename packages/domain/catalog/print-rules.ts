// MFG-04 5.6.4: a print method is offered only when the product enables it, the fabric meets the method's
// composition rules (and is not overridden as not allowed), the colour suits it, and the artwork fits its limits.
export type PrintRule = {
  id: string; name: string; code: string | null;
  min_cotton_pct: number | null; min_polyester_pct: number | null; light_only: boolean;
  max_colors: number | null; gradient_support: boolean;
  recommended_min_qty: number | null; recommended_max_qty: number | null;
};
export type Fabric = { label: string; cotton_pct: number | null; polyester_pct: number | null };
export type Override = { material: string; method_id: string; allowed: boolean; reason: string };
export type Artwork = { colors?: number | null; gradient?: boolean | null };

const methodLabel: Record<string, string> = { dtg: "DTG", screen_print: "Screen print", vinyl: "Heat-transfer vinyl", sublimation: "Sublimation", embroidery: "Embroidery" };
const methodLabelVi: Record<string, string> = { dtg: "DTG", screen_print: "In lụa", vinyl: "Decal ép nhiệt", sublimation: "In chuyển nhiệt", embroidery: "Thêu" };
export const printMethodLabel = (m: Pick<PrintRule, "code" | "name">, lang: "en" | "vi" = "en") =>
  (m.code && (lang==="vi" ? methodLabelVi : methodLabel)[m.code]) || m.name;

/** Owner decision 2026-11-25: gradients on these methods need a special technique. */
export const gradientNote = (code: string | null) => code === "screen_print" || code === "embroidery" ? "Gradients use a special technique; the workshop must confirm." : null;

/** Returns null when the method may be used, otherwise a customer-facing reason. */
export function printProblem(m: PrintRule, fabric: Fabric | undefined, colorIsLight: boolean | undefined, overrides: Override[] = [], artwork: Artwork = {}, display: { lang?: "vi" | "en"; fabricLabel?: string } = {}): string | null {
  const label = printMethodLabel(m, display.lang);
  const vi = display.lang === "vi";
  if (vi && !fabric) return `Cần chọn vải để dùng ${label}.`;
  if (!fabric) return `${label} needs a selected fabric.`;
  const o = overrides.find(x => x.material === fabric.label && x.method_id === m.id);
  const fabricLabel = display.fabricLabel ?? fabric.label;
  if (o && !o.allowed) return vi ? `Không thể dùng ${label} trên ${fabricLabel}: ${o.reason}` : `${label} is not available on ${fabricLabel}: ${o.reason}`;
  if (!o) {
    if (m.min_cotton_pct !== null && (fabric.cotton_pct === null || fabric.cotton_pct < m.min_cotton_pct)) return vi ? `${label} cần ít nhất ${m.min_cotton_pct}% cotton. ${fabricLabel} ${fabric.cotton_pct === null ? "chưa có thành phần xác nhận" : `có ${fabric.cotton_pct}% cotton`}.` : `${label} needs at least ${m.min_cotton_pct}% cotton; ${fabricLabel} ${fabric.cotton_pct === null ? "has no confirmed composition" : `has ${fabric.cotton_pct}%`}.`;
    if (m.min_polyester_pct !== null && (fabric.polyester_pct === null || fabric.polyester_pct < m.min_polyester_pct)) return vi ? `${label} cần ít nhất ${m.min_polyester_pct}% polyester. ${fabricLabel} ${fabric.polyester_pct === null ? "chưa có thành phần xác nhận" : `có ${fabric.polyester_pct}% polyester`}.` : `${label} needs at least ${m.min_polyester_pct}% polyester; ${fabricLabel} ${fabric.polyester_pct === null ? "has no confirmed composition" : `has ${fabric.polyester_pct}%`}.`;
  }
  if (m.light_only && colorIsLight !== true) return vi ? `${label} chỉ dùng được trên vải màu sáng.` : `${label} works only on light colours.`;
  if (artwork.colors != null && m.max_colors !== null && artwork.colors > m.max_colors) return vi ? `${label} hỗ trợ tối đa ${m.max_colors} màu.` : `${label} supports at most ${m.max_colors} colours.`;
  if (artwork.gradient && !m.gradient_support) return vi ? `${label} không thể in màu chuyển sắc.` : `${label} cannot reproduce gradients.`;
  return null;
}

/** Quantity outside the recommended range is advice, never a block (MFG-04 5.6.4). */
export function printQuantityWarning(m: PrintRule, quantity: number): string | null {
  const label = printMethodLabel(m);
  if (m.recommended_min_qty !== null && quantity < m.recommended_min_qty) return `${label} usually starts from about ${m.recommended_min_qty} garments.`;
  if (m.recommended_max_qty !== null && quantity > m.recommended_max_qty) return `${label} suits up to about ${m.recommended_max_qty} garments; consider another method.`;
  return null;
}
