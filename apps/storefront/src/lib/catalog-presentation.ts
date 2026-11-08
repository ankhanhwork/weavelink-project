const presentation = {
  "DEMO-MFG04-WORK-01": ["Áo Gile Bảo Hộ Màu Xanh Coban Phối Xám Nổi Bật", "/images/catalog/work-01.webp"],
  "DEMO-MFG04-WORK-02": ["Áo Phản Quang Màu Cam Tay Ngắn Thiết Kế Tiện Dụng", "/images/catalog/work-02.webp"],
  "DEMO-MFG04-WORK-03": ["Áo Phản Quang Sơ Mi Màu Nâu Phối Bạc", "/images/catalog/work-03.webp"],
  "DEMO-MFG04-WORK-04": ["Áo Gile Bảo Hộ Màu Hồng Phối Trắng Nổi Bật", "/images/catalog/work-04.webp"],
  "DEMO-MFG04-WORK-05": ["Áo Phản Quang Màu Hồng Neon Phối Trắng Nổi Bật", "/images/catalog/work-05.webp"],
  "DEMO-MFG04-WORK-06": ["Áo Phản Quang Kiểu Sơ Mi Màu Xanh Dương Hiện Đại", "/images/catalog/work-06.webp"],
  "DEMO-MFG04-WORK-07": ["Đồng phục bảo hộ lao động BH20", "/images/catalog/work-07.webp"],
  "DEMO-MFG04-WORK-08": ["Đồng phục bảo hộ lao động BH32", "/images/catalog/work-08.webp"],
  "DEMO-MFG04-JACKET-01": ["Áo khoác gió đồng phục phối màu thể thao", "/images/catalog/jacket-01.webp"],
  "DEMO-MFG04-JACKET-02": ["Áo khoác đồng phục cổ đứng hiện đại", "/images/catalog/jacket-02.webp"],
  "DEMO-MFG04-JACKET-03": ["Áo khoác đồng phục phối màu tối giản", "/images/catalog/jacket-03.webp"],
  "DEMO-MFG04-JACKET-04": ["Áo khoác đồng phục AK39", "/images/catalog/jacket-04.webp"],
  "DEMO-MFG04-JACKET-05": ["Áo khoác đồng phục AK23", "/images/catalog/jacket-05.webp"],
  "DEMO-MFG04-JACKET-06": ["Áo khoác đồng phục AK34", "/images/catalog/jacket-06.webp"],
  "DEMO-MFG04-JACKET-07": ["Áo Khoác Đồng Phục 01 Màu Xanh Dương Thể Thao, Trẻ Trung", "/images/catalog/jacket-07.webp"],
  "DEMO-MFG04-JACKET-08": ["Áo khoác gió đồng phục có mũ phối màu trẻ trung (AK37)", "/images/catalog/jacket-08.webp"],
  "DEMO-POLO-002": ["Áo polo đồng phục xanh navy viền trắng", "/images/catalog/polo-01.webp"],
  "DEMO-MFG04-POLO-01": ["Áo polo đồng phục xám phối xanh dương", "/images/catalog/polo-02.webp"],
  "DEMO-MFG04-POLO-02": ["Áo polo đồng phục trắng phối đỏ đô", "/images/catalog/polo-03.webp"],
  "DEMO-MFG04-POLO-03": ["Áo polo đồng phục xanh lá phối vàng", "/images/catalog/polo-04.webp"],
} satisfies Record<string, readonly [name: string, image: string]>;

export function presentCatalogProduct<T extends { sku: string; name: string }>(product: T) {
  const item = presentation[product.sku as keyof typeof presentation];
  return item ? { ...product, name: item[0], catalog_image_url: item[1] } : product;
}

export function hasCatalogPresentation(sku: string) {
  return sku in presentation;
}
