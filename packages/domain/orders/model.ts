export const orderStates = [
  "AwaitingDigitalApproval",
  "DigitalDesignApproved",
  "SampleInPreparation",
  "SampleShipped",
  "PendingContract",
  "AwaitingDeposit",
  "Confirmed",
  "InProduction",
  "Shipped",
  "DeliveredAwaitingBalance",
  "Completed",
  "Cancelled",
] as const;

export type OrderState = typeof orderStates[number];

const nextState: Partial<Record<OrderState, OrderState>> = {
  AwaitingDigitalApproval: "DigitalDesignApproved",
  DigitalDesignApproved: "SampleInPreparation",
  SampleInPreparation: "SampleShipped",
  SampleShipped: "PendingContract",
  PendingContract: "AwaitingDeposit",
  AwaitingDeposit: "Confirmed",
  Confirmed: "InProduction",
  InProduction: "Shipped",
  Shipped: "DeliveredAwaitingBalance",
  DeliveredAwaitingBalance: "Completed",
};

export function canAdvanceOrder(from: OrderState, to: OrderState, evidence: {
  digitalApproval?: boolean;
  sampleStarted?: boolean;
  sampleDispatch?: boolean;
  approvedSample?: boolean;
  signedContract?: boolean;
  verifiedDeposit?: boolean;
  productionStart?: boolean;
  shipment?: boolean;
  verifiedReceipt?: boolean;
  settledBalance?: boolean;
  balanceDueVnd?: number;
} = {}) {
  if (nextState[from] !== to) return false;
  const gate: Partial<Record<OrderState, boolean>> = {
    AwaitingDigitalApproval: evidence.digitalApproval,
    DigitalDesignApproved: evidence.sampleStarted,
    SampleInPreparation: evidence.sampleDispatch,
    SampleShipped: evidence.approvedSample,
    PendingContract: evidence.signedContract,
    AwaitingDeposit: evidence.verifiedDeposit,
    Confirmed: evidence.productionStart,
    InProduction: evidence.shipment,
    Shipped: evidence.verifiedReceipt,
    DeliveredAwaitingBalance: evidence.settledBalance || evidence.balanceDueVnd === 0,
  };
  if (!gate[from]) return false;
  return true;
}

export function canCancelMvpOrder(state: OrderState, depositCaptured: boolean) {
  return !depositCaptured && [
    "AwaitingDigitalApproval",
    "DigitalDesignApproved",
    "SampleInPreparation",
    "SampleShipped",
    "PendingContract",
    "AwaitingDeposit",
  ].includes(state);
}

export function depositDueVnd(totalVnd: number, percent: number) {
  if (!Number.isSafeInteger(totalVnd) || totalVnd < 0 || !Number.isInteger(percent) || percent < 0 || percent > 100) {
    throw new RangeError("Invalid contract total or deposit percentage.");
  }
  return Math.floor(totalVnd * percent / 100);
}

export function balanceDueVnd(totalVnd: number, acceptedDepositVnd: number, acceptedCreditVnd: number) {
  if (![totalVnd, acceptedDepositVnd, acceptedCreditVnd].every(Number.isSafeInteger) || totalVnd < 0 || acceptedDepositVnd < 0 || acceptedCreditVnd < 0) {
    throw new RangeError("Invalid order payment amounts.");
  }
  const balance = totalVnd - acceptedDepositVnd - acceptedCreditVnd;
  if (balance < 0) throw new RangeError("Accepted payments cannot exceed the contract total.");
  return balance;
}

export function orderDesignSnapshotMatches(order: { designVersionId: string; productVersionId: string }, current: {
  designVersionId: string; productVersionId: string; productStatus: string; productVersion: number; currentProductVersion: number;
} | null) {
  return !!current && current.designVersionId === order.designVersionId && current.productVersionId === order.productVersionId &&
    current.productStatus === "Published" && current.productVersion === current.currentProductVersion;
}
