// Display grouping only: Published products that share a category and base name ("Áo polo doanh nghiệp" and its "· Demo N" material variants) form one garment style.
// No product data or price is changed; each card and each material still points at a real Published product.
// MFG-04 5.6.1: every garment line is listed; jackets and protective wear were hidden before.
export const CATALOG_LINES = ["Thun", "Polo", "Sơ mi", "Khoác", "Bảo hộ", "Thể thao", "Mũ nón", "Phụ kiện"] as const;

export const styleName = (name: string) => name.replace(/\s*·\s*Demo\s*\d+\s*$/i, "").trim();

// Display names for the three canonical demo styles (database names stay unchanged; used only on Catalog cards and the product page).
const displayNames: [RegExp, string][] = [[/^Áo polo doanh nghiệp/, "Áo polo cổ bẻ"], [/^Sơ mi công sở/, "Áo sơ mi tay dài"], [/^Áo thun cổ tròn dáng suông$/, "Áo thun cổ tròn tay ngắn"], [/^Áo thun cổ tròn(?= · Demo|$)/, "Áo thun cổ tròn tay ngắn"]];
export const displayName = (name: string) => displayNames.reduce((n, [from, to]) => n.replace(from, to), name);
const styleKey = (name: string) => displayName(styleName(name));

type Item = { product_id: string; category: string; name: string; base_unit_price_vnd: number; price_from?: number; price_best?: number; best_qty?: number; materials: string[] };

const cheaper = (a: Item, b: Item) => a.base_unit_price_vnd - b.base_unit_price_vnd || a.product_id.localeCompare(b.product_id);

// Groups items in the order of their first member. The representative is the member that carries the plain style name (the base SKU), else the cheapest.
export function groupStyles<T extends Item>(items: T[]) {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = `${item.category}\u0000${styleKey(item.name)}`;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups.values()].map(members => {
    const rep = members.filter(m => m.name === styleName(m.name)).sort(cheaper)[0] ?? [...members].sort(cheaper)[0];
    return {
      ...rep,
      style_name: styleKey(rep.name),
      variant_count: members.length,
      price_from: Math.min(...members.map(m => m.price_from ?? m.base_unit_price_vnd)),
      ...(([b]) => ({ price_best: b.price_best, best_qty: b.best_qty }))([...members].sort((a, b) => (a.price_best ?? a.base_unit_price_vnd) - (b.price_best ?? b.base_unit_price_vnd))),
      style_materials: [...new Set(members.flatMap(m => m.materials))],
    };
  });
}

// One entry per material of the style: the cheapest Published product that offers it, so the shopper can switch material without a new pricing rule.
export function materialVariants(members: Item[]) {
  const byMaterial = new Map<string, Item>();
  for (const member of [...members].sort(cheaper)) for (const material of member.materials) if (!byMaterial.has(material)) byMaterial.set(material, member);
  return [...byMaterial].map(([material, member]) => ({ material, product_id: member.product_id, base_unit_price_vnd: member.base_unit_price_vnd }));
}
