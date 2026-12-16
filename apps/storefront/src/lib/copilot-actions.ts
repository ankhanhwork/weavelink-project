export const chatActions = {
  start_compare: {
    en: ["Compare products", "Which products would you like to compare? Choose 2 or 3 of the same type below."],
    vi: ["So sánh sản phẩm", "Bạn muốn so sánh sản phẩm nào? Hãy chọn 2 hoặc 3 sản phẩm cùng loại bên dưới."],
  },
  start_product: {
    en: ["Ask about products", "Which product would you like to know more about?"],
    vi: ["Hỏi về sản phẩm", "Bạn muốn tìm hiểu sản phẩm nào?"],
  },
  start_policy: {
    en: ["Ask about shopping policies", "What would you like to know about Dony’s shopping policies?"],
    vi: ["Hỏi chính sách mua hàng", "Bạn muốn biết gì về chính sách mua hàng của Dony?"],
  },
} as const;
export type ChatAction = keyof typeof chatActions;
