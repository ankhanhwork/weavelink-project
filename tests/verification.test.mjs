import assert from "node:assert/strict";
import { test } from "node:test";
import { verificationToken, validateRegistration } from "../packages/auth/src/verification.ts";

test("BR-003: registration validates confirmation, names and Unicode password length", () => {
  const input = { full_name: "  Synthetic Customer  ", email: " DEMO@example.invalid ", password: " twelve spaces ", confirmation: " twelve spaces ", role: "SystemAdmin" };
  assert.deepEqual(validateRegistration(input), { full_name: "Synthetic Customer", email: "demo@example.invalid", password: input.password });
  assert.throws(() => validateRegistration({ ...input, confirmation: "different" }));
  assert.throws(() => validateRegistration({ ...input, full_name: " " }));
  assert.throws(() => validateRegistration({ ...input, password: "short", confirmation: "short" }));
  assert.throws(() => validateRegistration({ ...input, password: "a".repeat(129), confirmation: "a".repeat(129) }));
  assert.equal([...validateRegistration({ ...input, password: "😀".repeat(128), confirmation: "😀".repeat(128) }).password].length,128);
});

test("BR-005: delivery regenerates the same opaque verification token without storing it", () => {
  process.env.AUTH_TOKEN_DERIVATION_KEY = "a".repeat(64);
  const id = "00000000-0000-4000-8000-000000000001";
  const token = verificationToken(id);
  assert.match(token,/^[a-f0-9]{64}$/);
  assert.equal(verificationToken(id),token);
  assert.notEqual(verificationToken(id.replace(/1$/, "2")),token);
  process.env.AUTH_TOKEN_DERIVATION_KEY = "b".repeat(64);
  assert.notEqual(verificationToken(id),token);
  delete process.env.AUTH_TOKEN_DERIVATION_KEY;
  assert.throws(() => verificationToken(id));
});
