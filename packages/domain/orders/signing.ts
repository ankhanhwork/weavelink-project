// MFG-09 FR-008 full-system signing (S38 #8/#9/#12): password reauthentication no older than 5 minutes issues a
// single-use challenge bound to the contract id/version/hash that expires after 10 minutes.
export const REAUTH_MAX_AGE_MS = 5 * 60_000, CHALLENGE_TTL_MS = 10 * 60_000;

/** BR: the typed name must equal the account full name after trim and Vietnamese case folding. */
export const signerNameMatches = (typed: unknown, fullName: unknown) =>
  typeof typed === "string" && typeof fullName === "string" && typed.trim().length > 0 && typed.trim().length <= 100 &&
  typed.trim().toLocaleLowerCase("vi-VN") === fullName.trim().toLocaleLowerCase("vi-VN");

type Challenge = { contract_id: string; contract_version: number; content_sha256: string; reauthenticated_at: string | Date; expires_at: string | Date; used_at: string | Date | null };
/** Returns why a stored challenge cannot sign this contract version, or null when it can. */
export function challengeProblem(c: Challenge | null | undefined, contract: { contract_id: string; version: number; content_sha256: string }, now: Date = new Date()) {
  if (!c) return "CHALLENGE_INVALID";
  if (c.used_at) return "CHALLENGE_USED";
  if (now.getTime() >= new Date(c.expires_at).getTime()) return "CHALLENGE_EXPIRED";
  if (c.contract_id !== contract.contract_id || Number(c.contract_version) !== Number(contract.version) || c.content_sha256 !== contract.content_sha256) return "CHALLENGE_MISMATCH";
  // The challenge was issued at most 5 minutes after reauthentication, so its own 10-minute lifetime is the only clock here.
  return null;
}
