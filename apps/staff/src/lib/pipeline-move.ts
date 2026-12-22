// How a Sales Pipeline card may move (S27 section 3.4). The server checks every gate again; this only decides what the board offers.
export const OPEN_PATH = ["LEAD_IN", "ASSIGNED", "CONTACTED", "DESIGN_CONSULTATION", "PROPOSAL_QUOTATION"] as const;

export type MovableCard = { stage: string; order_id?: string | null; kind?: string; version?: number | null };
export type Drop =
  | { ok: true; via: "assign" | "lost" | "gates" }
  | { ok: false; reason: string };

/** A card can be dragged when it is an open lead the user may move; order cards follow their order. */
export function canDrag(card: MovableCard, admin: boolean): boolean {
  if (card.order_id || card.kind !== "consultation" || !card.version) return false;
  if (card.stage.startsWith("CLOSED_")) return false;
  return card.stage !== "LEAD_IN" || admin;
}

/** What dropping the card on a column does: open the matching popup, move it, or say why not. */
export function dropOn(card: MovableCard, to: string, admin: boolean): Drop {
  const from = card.stage;
  if (to === from) return { ok: false, reason: "" };
  if (!canDrag(card, admin)) return { ok: false, reason: card.order_id ? "This card follows its order. It moves on its own as the order moves (design approval, sample, contract, deposit), so it cannot be dragged by hand." : "You cannot move this card." };
  if (to === "CLOSED_LOST") return { ok: true, via: "lost" };
  if (to === "CLOSED_WON") return { ok: false, reason: "Closed Won is set by the system when the deposit is confirmed." };
  if (to === "SAMPLE_CONTRACT") return { ok: false, reason: "Contract & deposit and Production follow the order; they cannot be set by hand." };
  if (to === "LEAD_IN") return { ok: false, reason: from === "ASSIGNED" ? "" : "A card cannot move back into Lead In." };
  const a = OPEN_PATH.indexOf(from as never), b = OPEN_PATH.indexOf(to as never);
  if (a < 0 || b < 0) return { ok: false, reason: "That move is not allowed." };
  if (b < a) return { ok: false, reason: "Cards only move forward." };
  if (from === "LEAD_IN") return to === "ASSIGNED" ? { ok: true, via: "assign" } : { ok: false, reason: "Assign this lead to a Sales first (use its Assign button). It can move on after the Sales has contacted the customer." };
  return { ok: true, via: "gates" };
}
