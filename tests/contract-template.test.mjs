import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TEMPLATE_BODY_MAX, renderTemplate, templatePlaceholders, validateTemplate } from "../packages/domain/orders/contract-template.ts";

test("S44: a safe allowlisted template validates", () => {
  assert.deepEqual(validateTemplate("School uniform contract", "Order {{order.id}}. Customer {{ customer.full_name }}. Deposit {{order.deposit_due_vnd}}."), {});
  assert.deepEqual(templatePlaceholders("{{order.id}} {{order.id}} {{shipping_address}}"), ["order.id", "shipping_address"]);
});

test("S44: scripts, HTML, unknown or broken placeholders and bad names are rejected", () => {
  assert.match(validateTemplate("A", "<script>alert(1)</script>").template_body, /HTML/);
  assert.match(validateTemplate("A", "Hi <b>there</b>").template_body, /HTML/);
  assert.match(validateTemplate("A", "Pay {{order.secret}} now").template_body, /order\.secret/);
  assert.match(validateTemplate("A", "Pay {{order.total_vnd} now").template_body, /Close every placeholder/);
  assert.ok(validateTemplate("", "Body").name);
  assert.ok(validateTemplate("x".repeat(121), "Body").name);
  assert.ok(validateTemplate("A", "   ").template_body);
  // A plain less-than sign in prose is still allowed.
  assert.deepEqual(validateTemplate("A", "Deposit < 100% of the total."), {});
});

test("MFG-09 BR-003: rendering fills only allowlisted values", () => {
  assert.equal(renderTemplate("Order {{order.id}} · {{ order.total_vnd }} · {{order.source_design_request_id}}", { "order.id": "SO-2026-0001", "order.total_vnd": "1.680.000 VND" }),
    "Order SO-2026-0001 · 1.680.000 VND · —");
});

test("MFG-09 FR-006: published B2B and B2C bodies are valid and both languages match", () => {
  const load = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8").replaceAll("\r\n", "\n");
  const clauseChanges = [...load("supabase/migrations/20261224102124_contract_cancellation_clause.sql").matchAll(/\$old\$(.+?)\$old\$,\s*\$new\$(.+?)\$new\$/g)];
  assert.equal(clauseChanges.length, 2);
  const bodies = load("supabase/migrations/20261218131000_contract_templates_formal_layout.sql").split("$body$").filter((_, i) => i % 2 === 1)
    .map(body => clauseChanges.reduce((text, [, before, after]) => text.replace(before, after), body));
  assert.equal(bodies.length, 4);
  for (const body of bodies) assert.deepEqual(validateTemplate("Contract", body), {});
  const clauses = body => [...body.matchAll(/^(?:ĐIỀU |ARTICLE )?(\d+(?:\.\d+)?)\. /gm)].map(m => m[1]);
  ["b2b-business", "b2c-individual"].forEach((file, i) => {
    const [vi, en] = ["vi", "en"].map(lang => load(`docs/build/contract-templates/${file}.${lang}.txt`).trim());
    assert.equal(bodies[i], vi);
    assert.equal(bodies[i + 2], en);
    for (const text of [vi, en]) assert.ok(text.length <= TEMPLATE_BODY_MAX);
    assert.deepEqual(clauses(en), clauses(vi));
    assert.deepEqual(templatePlaceholders(en), templatePlaceholders(vi));
  });
});
