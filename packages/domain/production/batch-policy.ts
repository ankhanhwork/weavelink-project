// MFG-10 v5.1: the Batch policy a Customer must accept before joining a batch. Figures come from the live Staff
// settings; everything else restates the spec rules (BR-001…BR-017, US-1…US-4). Bump the version when the wording changes.
export const BATCH_POLICY_VERSION = "batch-2026-12-29.1";

export type PolicyRules = { floorPercent: number; minOrders: number; customerSharePct: number; openDays: number };
export type PolicySection = { title: string; items: string[] };

export function batchPolicySections(r: PolicyRules): PolicySection[] {
  return [
    { title: "1. What a batch is", items: [
      "A batch gathers several small orders with the same garment model, the same fabric and the same fabric colour into one shared cutting and sewing run at Dony.",
      "Each order keeps its own print or embroidery. Decoration, quality check, packing and delivery are done per order, and different decoration methods may share one batch.",
      "In exchange for waiting for other customers, you pay a price between your order-alone tier and the batch-target tier (section 3).",
    ] },
    { title: "2. Who can join", items: [
      "Orders of 10 to 299 garments for a product that Dony has enabled for batches. Business buyers and individuals are both eligible.",
      "An order can only join a batch whose target is above its own quantity: Batch 50 takes 10–49 garments, Batch 100 takes 10–99, Batch 300 takes 10–299.",
      "Your needed-by date must be later than the estimated delivery date. If no batch can deliver in time, only ordering alone is offered.",
      "Orders are never split. An open batch is offered only if it still has room for your whole order and your garments do not make it late for customers already in it.",
    ] },
    { title: "3. Price", items: [
      `Your batch price per garment = your order-alone tier price + ${r.customerSharePct}% of the difference between the batch-target tier price and your order-alone tier price, rounded to whole VND.`,
      "The price shown when you join never goes up, even if other customers leave or Dony edits its settings.",
      "Your price can go down once: if the Ready garments have reached a larger batch size when the batch closes, everyone in it gets the price of that size, as it was on the day you joined. Example: a Batch 50 that closes with 120 garments gets the Batch 100 price. Your contract carries the lower price.",
      "Shipping, tax, the design service fee and any sample fee are charged on top and are the same as when you order alone.",
    ] },
    { title: "4. Joining is free, nothing is paid yet", items: [
      "Joining reserves a place in the batch. No contract is signed and no money is taken until the batch closes.",
      "The delivery date shown before the batch closes is only an estimate. The official date is written in your contract after the batch closes.",
    ] },
    { title: "5. Samples", items: [
      "If your order needs or you request a sample, Dony makes and ships it while the batch is open. Your garments count as Ready only after you approve the sample. An order without a sample is Ready as soon as you join.",
      "A batch never waits for a sample.",
      "Please approve the sample within 1 working day after you receive it, or contact Dony if it is not right. If you do not answer, we send you a warning, and Dony staff may then close the order. The order never closes automatically; if staff close it, the sample fee is kept.",
      "If you dislike the sample for any reason you leave the batch and lose only the sample fee.",
    ] },
    { title: "6. When the batch closes", items: [
      `A batch stays open for at most ${r.openDays} days. It closes early when the Ready garments reach the target and at least ${r.minOrders} orders are Ready, otherwise at the closing date.`,
      "Only Ready garments count. Orders still waiting for a sample when the batch closes move to the next batch with the same garment, fabric and colour that can deliver by your needed-by date. If there is none, we notify you and you can order alone or cancel.",
      "After the batch closes, Dony makes your contract. You have 1 working day to sign it and pay the 50% deposit, counted from the later of the closing day and the day you receive the contract. The contract carries your batch price and the official delivery date.",
      "Dony buys fabric only after counting the signed orders, and production starts only after Sales Admin confirms the run.",
    ] },
    { title: "7. If the batch falls short", items: [
      `At the closing date, if the Ready garments are below ${r.floorPercent}% of the target, or fewer than ${r.minOrders} orders are Ready, we notify you. You choose to wait (the batch is extended once, and only if every member's needed-by date still fits) or to order alone at your own tier price. No money is at stake at this stage. If enough garments and orders become Ready while the batch is short, it closes for signing at once, as long as every member still receives by their date.`,
      "After the signing window, if the signed garments are below the floor or the signed orders are below the minimum, you choose to wait for the next batch, to order alone (you pay the tier difference and production starts immediately), or to cancel with a full deposit refund. These options are also written in your contract.",
      "If Dony cancels the batch before you pay the deposit, your contract is withdrawn and you owe nothing for it. You can order alone or cancel.",
      "If Dony cannot confirm the run because fabric or the production line is unavailable, you may order alone when available (with a new date) or receive a full refund.",
    ] },
    { title: "8. Signing and cancelling", items: [
      "If you do not sign and pay within the signing window, your registration expires and the order is cancelled.",
      "Two unsigned registrations within 30 days block you from joining batches for the next 30 days.",
      "Once the run is confirmed, cancelling follows the normal order rules: the deposit is not refunded.",
      "Wanting a different quantity after signing is treated as a cancellation and a new order, and the new quantity must fit the batch's accepted range.",
    ] },
    { title: "9. Your data", items: [
      "Other customers' artwork, identity, quantities and prices are never shown to you, and yours are never shown to them. Batch progress shows quantities only.",
    ] },
  ];
}
