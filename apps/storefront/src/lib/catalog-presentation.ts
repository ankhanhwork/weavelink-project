const presentation = {
  "DEMO-MFG04-WORK-01": "/images/catalog/work-01.webp",
  "DEMO-MFG04-WORK-02": "/images/catalog/work-02.webp",
  "DEMO-MFG04-WORK-03": "/images/catalog/work-03.webp",
  "DEMO-MFG04-WORK-04": "/images/catalog/work-04.webp",
  "DEMO-MFG04-WORK-05": "/images/catalog/work-05.webp",
  "DEMO-MFG04-WORK-06": "/images/catalog/work-06.webp",
  "DEMO-MFG04-WORK-07": "/images/catalog/work-07.webp",
  "DEMO-MFG04-WORK-08": "/images/catalog/work-08.webp",
  "DEMO-MFG04-JACKET-01": "/images/catalog/jacket-01.webp",
  "DEMO-MFG04-JACKET-02": "/images/catalog/jacket-02.webp",
  "DEMO-MFG04-JACKET-03": "/images/catalog/jacket-03.webp",
  "DEMO-MFG04-JACKET-04": "/images/catalog/jacket-04.webp",
  "DEMO-MFG04-JACKET-05": "/images/catalog/jacket-05.webp",
  "DEMO-MFG04-JACKET-06": "/images/catalog/jacket-06.webp",
  "DEMO-MFG04-JACKET-07": "/images/catalog/jacket-07.webp",
  "DEMO-MFG04-JACKET-08": "/images/catalog/jacket-08.webp",
  "DEMO-POLO-002": "/images/catalog/polo-collar.webp",
  "DEMO-MFG04-POLO-01": "/images/catalog/polo-02.webp",
  "DEMO-MFG04-POLO-02": "/images/catalog/polo-03.webp",
  "DEMO-MFG04-POLO-03": "/images/catalog/polo-04.webp",
  "DEMO-STYLE-TEE-VNECK": "/images/catalog/tee-vneck.webp",
  "DEMO-STYLE-TEE-OVERSIZE": "/images/catalog/tee-oversize.webp",
  "DEMO-STYLE-TEE-RAGLAN": "/images/catalog/tee-raglan.webp",
  "DEMO-STYLE-TEE-LONG": "/images/catalog/tee-long.webp",
  "DEMO-STYLE-POLO-LONG": "/images/catalog/polo-long.webp",
  "DEMO-STYLE-POLO-BAND": "/images/catalog/polo-band.webp",
  "DEMO-STYLE-SHIRT-SHORT": "/images/catalog/shirt-short.webp",
  "DEMO-STYLE-SHIRT-MANDARIN": "/images/catalog/shirt-mandarin.webp",
  "DEMO-STYLE-SHIRT-TECH": "/images/catalog/shirt-tech.webp",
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
