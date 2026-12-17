const presentation = {
  "WL-WORK-101": "/images/catalog/work-01.webp",
  "WL-WORK-102": "/images/catalog/work-02.webp",
  "WL-WORK-103": "/images/catalog/work-03.webp",
  "WL-WORK-104": "/images/catalog/work-04.webp",
  "WL-WORK-105": "/images/catalog/work-05.webp",
  "WL-WORK-106": "/images/catalog/work-06.webp",
  "WL-WORK-107": "/images/catalog/work-07.webp",
  "WL-WORK-108": "/images/catalog/work-08.webp",
  "WL-JACKET-101": "/images/catalog/jacket-01.webp",
  "WL-JACKET-102": "/images/catalog/jacket-02.webp",
  "WL-JACKET-103": "/images/catalog/jacket-03.webp",
  "WL-JACKET-104": "/images/catalog/jacket-04.webp",
  "WL-JACKET-105": "/images/catalog/jacket-05.webp",
  "WL-JACKET-106": "/images/catalog/jacket-06.webp",
  "WL-JACKET-107": "/images/catalog/jacket-07.webp",
  "WL-JACKET-108": "/images/catalog/jacket-08.webp",
  "WL-POLO-002": "/images/catalog/polo-collar.webp",
  "WL-POLO-101": "/images/catalog/polo-02.webp",
  "WL-POLO-102": "/images/catalog/polo-03.webp",
  "WL-POLO-103": "/images/catalog/polo-04.webp",
  "WL-TEE-VNECK": "/images/catalog/tee-vneck.webp",
  "WL-TEE-OVERSIZE": "/images/catalog/tee-oversize.webp",
  "WL-TEE-RAGLAN": "/images/catalog/tee-raglan.webp",
  "WL-TEE-LONG": "/images/catalog/tee-long.webp",
  "WL-POLO-LONG": "/images/catalog/polo-long.webp",
  "WL-POLO-BAND": "/images/catalog/polo-band.webp",
  "WL-SHIRT-SHORT": "/images/catalog/shirt-short.webp",
  "WL-SHIRT-MANDARIN": "/images/catalog/shirt-mandarin.webp",
  "WL-SHIRT-TECH": "/images/catalog/shirt-tech.webp",
} satisfies Record<string, string>;

// Names always come from the database so Catalog, detail, design and Staff agree; only the studio image is overridden.
// P1 (owner decision 2026-11-24): the generated garment photo (white, front) replaces the older studio image when it exists.
export function presentCatalogProduct<T extends { sku: string; cover_image_id?: string | null }>(product: T) {
  const image = product.cover_image_id ? `/api/catalog/images/${product.cover_image_id}` : presentation[product.sku as keyof typeof presentation];
  return image ? { ...product, catalog_image_url: image } : product;
}

// Studio image when one exists, otherwise the validated product image stored in the database.
export function catalogImageSrc(product: { catalog_image_url?: string; image_id?: string | null }) {
  return product.catalog_image_url ?? (product.image_id ? `/api/catalog/images/${product.image_id}` : undefined);
}

// Classroom demo names end with " · Demo n" and demo descriptions say they are synthetic; shoppers never see either.
export const cleanName=(name:string)=>String(name??"").replace(/\s*·\s*Demo\s*\d+\s*$/i,"").trim();
export const cleanDescription=(text:string|null|undefined)=>!text||/giả lập|dữ liệu demo|demo data/i.test(text)?null:text;
