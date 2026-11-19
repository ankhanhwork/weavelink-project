// English UI shows raw state codes in places (e.g. "PendingContract"); this maps them to readable English.
export const enLabels: Record<string, string> = {
  AwaitingDigitalApproval: "Awaiting digital approval", DigitalDesignApproved: "Digital design approved", SampleInPreparation: "Sample in preparation",
  SampleShipped: "Sample shipped", SampleApproved: "Sample approved", PendingContract: "Pending contract", AwaitingDeposit: "Awaiting deposit",
  InProduction: "In production", DeliveredAwaitingBalance: "Delivered, awaiting balance", ScheduledOpen: "Scheduled (open)",
  UnderReview: "Under review", BusinessBuyer: "Business buyer", ResellerShop: "Reseller shop", SalesAdmin: "Sales Admin", SystemAdmin: "System Admin",
  LEAD_IN: "Lead in", DESIGN_CONSULTATION: "Design consultation", PROPOSAL_QUOTATION: "Proposal & quotation", CLOSED_WON: "Closed won", CLOSED_LOST: "Closed lost",
  // Catalogue data is stored in Vietnamese; English UI shows these names. " · Demo N" suffixes pass through.
  "Áo polo cổ bẻ": "Polo shirt, turn-down collar", "Áo polo cổ trụ": "Polo shirt, band collar", "Áo polo doanh nghiệp": "Corporate polo shirt",
  "Áo polo tay dài": "Long-sleeve polo shirt", "Áo sơ mi cổ tàu": "Mandarin-collar shirt", "Áo sơ mi kỹ thuật": "Technical shirt",
  "Áo sơ mi tay dài": "Long-sleeve shirt", "Áo sơ mi tay ngắn": "Short-sleeve shirt", "Sơ mi công sở": "Office shirt",
  "Áo thun cổ tim": "V-neck T-shirt", "Áo thun cổ tròn": "Crew-neck T-shirt", "Áo thun cổ tròn tay ngắn": "Short-sleeve crew-neck T-shirt",
  "Áo thun cổ tròn dáng suông": "Relaxed-fit crew-neck T-shirt", "Áo thun cổ tròn tay dài": "Long-sleeve crew-neck T-shirt",
  "Áo thun form rộng tay lỡ": "Oversized half-sleeve T-shirt", "Áo thun tay Raglan": "Raglan-sleeve T-shirt",
  "Áo bảo hộ lao động": "Workwear shirt", "Quần bảo hộ lao động": "Workwear trousers", "Áo khoác đồng phục": "Uniform jacket",
  "Đồng phục": "Uniforms", "Bảo hộ": "Workwear", "Khoác": "Jackets", "Sơ mi": "Shirts", "Thun": "T-shirts", "Polo": "Polo",
  "Vải kaki bảo hộ": "Workwear khaki", "Vải phản quang": "Reflective fabric", "Polyester chống nhăn": "Wrinkle-resistant polyester",
  "Đồ bảo hộ lao động": "Workwear",
  ASSIGNED: "Assigned", CONTACTED: "Contacted", QUALIFIED: "Qualified", DEPOSIT: "Deposit", BALANCE: "Balance",
};
