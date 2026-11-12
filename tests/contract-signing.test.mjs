import test from "node:test";
import assert from "node:assert/strict";
import { CHALLENGE_TTL_MS, REAUTH_MAX_AGE_MS, challengeProblem, signerNameMatches } from "../packages/domain/orders/signing.ts";

test("FR-008: typed name matches the account name after trim and case folding", () => {
  assert.equal(signerNameMatches("  bùi nhật KHANG ", "Bùi Nhật Khang"), true);
  assert.equal(signerNameMatches("demo.user07@example.invalid", "Bùi Nhật Khang"), false);
  assert.equal(signerNameMatches("   ", "x"), false);
  assert.equal(signerNameMatches("a".repeat(101), "a".repeat(101)), false);
});

test("FR-008: a challenge is single-use, expires after 10 minutes and binds id/version/hash", () => {
  assert.equal(REAUTH_MAX_AGE_MS, 300000); assert.equal(CHALLENGE_TTL_MS, 600000);
  const issued = new Date("2026-11-11T10:00:00Z"), contract = { contract_id: "c1", version: 2, content_sha256: "h" };
  const c = { contract_id: "c1", contract_version: 2, content_sha256: "h", reauthenticated_at: issued, expires_at: new Date(issued.getTime() + CHALLENGE_TTL_MS), used_at: null };
  assert.equal(challengeProblem(c, contract, new Date("2026-11-11T10:09:59Z")), null);
  assert.equal(challengeProblem(c, contract, new Date("2026-11-11T10:10:00Z")), "CHALLENGE_EXPIRED");
  assert.equal(challengeProblem({ ...c, used_at: issued }, contract, issued), "CHALLENGE_USED");
  assert.equal(challengeProblem(c, { ...contract, version: 3 }, issued), "CHALLENGE_MISMATCH");
  assert.equal(challengeProblem(c, { ...contract, content_sha256: "other" }, issued), "CHALLENGE_MISMATCH");
  assert.equal(challengeProblem(null, contract, issued), "CHALLENGE_INVALID");
});
