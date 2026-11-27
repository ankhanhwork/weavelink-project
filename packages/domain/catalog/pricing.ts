// MFG-04 BR-008 / 5.6.2: one volume tier by total quantity, plus the per-garment material surcharge.
// One place for the "From" prices so the catalog card, the product page and Staff always show the same numbers.
export type Tier = { from: number; to: number | null; unit_price_vnd: number };

export const tierFor = (tiers: Tier[], quantity: number) =>
  tiers.find(t => quantity >= t.from && (t.to === null || quantity <= t.to));

// from: price per garment at the minimum order with the cheapest material.
// best: the lowest price per garment any order can reach (cheapest tier at or above the MOQ, cheapest material).
export function priceSummary(tiers: Tier[], surcharges: number[], moq: number) {
  const reachable = tiers.filter(t => t.to === null || t.to >= moq);
  if (!reachable.length) return null;
  const material = surcharges.length ? Math.min(...surcharges) : 0;
  const start = tierFor(reachable, moq) ?? [...reachable].sort((a, b) => a.from - b.from)[0];
  const best = [...reachable].sort((a, b) => a.unit_price_vnd - b.unit_price_vnd || a.from - b.from)[0];
  return {
    from: start.unit_price_vnd + material, from_qty: moq, from_tier: start.unit_price_vnd,
    best: best.unit_price_vnd + material, best_qty: Math.max(best.from, moq), best_tier: best.unit_price_vnd,
    material,
  };
}
