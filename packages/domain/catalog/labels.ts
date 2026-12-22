const legacyEnglish: Readonly<Record<string, string>> = {
  "Thun": "T-shirts",
  "Sơ mi": "Shirts",
  "Khoác": "Jackets",
  "Bảo hộ": "Workwear",
  "Thể thao": "Sportswear",
  "Mũ nón": "Hats and caps",
  "Phụ kiện": "Accessories",
  "Đồng phục": "Uniforms",
  "Đồ bảo hộ lao động": "Protective workwear",
};

export function catalogLabel(value: string, lang: "en" | "vi"): string {
  return lang === "en" && Object.hasOwn(legacyEnglish, value) ? legacyEnglish[value] : value;
}
