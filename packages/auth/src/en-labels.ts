// English UI shows raw state codes in places (e.g. "PendingContract"); this maps them to readable English.
export const enLabels: Record<string, string> = {
  AwaitingDigitalApproval: "Awaiting digital approval", DigitalDesignApproved: "Digital design approved", SampleInPreparation: "Sample in preparation",
  SampleShipped: "Sample shipped", SampleApproved: "Sample approved", PendingContract: "Pending contract", AwaitingDeposit: "Awaiting deposit",
  InProduction: "In production", DeliveredAwaitingBalance: "Delivered, awaiting balance", ScheduledOpen: "Scheduled (open)",
  UnderReview: "Under review", BusinessBuyer: "Business buyer", ResellerShop: "Reseller shop", SalesAdmin: "Sales Admin", SystemAdmin: "System Admin",
  LEAD_IN: "Lead in", DESIGN_CONSULTATION: "Design consultation", PROPOSAL_QUOTATION: "Proposal & quotation", CLOSED_WON: "Closed won", CLOSED_LOST: "Closed lost",
  ASSIGNED: "Assigned", CONTACTED: "Contacted", QUALIFIED: "Qualified", DEPOSIT: "Deposit", BALANCE: "Balance",
};
