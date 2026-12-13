import type { OrderState } from "../../../../../../packages/domain/orders/model";

export const ORDER_OPTIONS: Record<OrderState, string> = {
  AwaitingDigitalApproval: "Awaiting design approval",
  DigitalDesignApproved: "Design approved",
  SampleInPreparation: "Preparing sample",
  SampleShipped: "Sample sent, awaiting approval",
  PendingContract: "Awaiting contract",
  AwaitingDeposit: "Awaiting deposit",
  Confirmed: "Deposit verified, awaiting production",
  InProduction: "In production",
  Shipped: "Shipped",
  DeliveredAwaitingBalance: "Delivered, awaiting balance",
  Completed: "Completed",
  Cancelled: "Cancelled",
};
