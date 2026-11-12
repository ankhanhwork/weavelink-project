import test from "node:test";
import assert from "node:assert/strict";
import { reportingWindow } from "../packages/domain/analytics/reporting-window.ts";

test("reporting defaults switch at Vietnam midnight and cover 30 local dates", () => {
  const before = reportingWindow(new Date("2026-11-08T16:59:59Z"));
  const after = reportingWindow(new Date("2026-11-08T17:00:00Z"));
  assert.equal(before.available_end_exclusive, "2026-11-09");
  assert.equal(after.available_end_exclusive, "2026-11-10");
  assert.equal(after.start_date, "2026-10-11");
  assert.equal(after.start_at, "2026-10-10T17:00:00.000Z");
  assert.equal(after.end_at_exclusive, "2026-11-09T17:00:00.000Z");
});

test("rolling calendar year clamps leap day and admits a 366-day span", () => {
  assert.equal(reportingWindow(new Date("2024-02-28T12:00:00Z")).available_start, "2023-02-28");
  const result = reportingWindow(new Date("2024-02-29T12:00:00Z"), {
    start_date: "2023-03-01", end_date: "2024-03-01",
  });
  assert.equal(result.start_date, "2023-03-01");
});

test("explicit exclusive endpoint preserves the whole selected final local day", () => {
  const result = reportingWindow(new Date("2026-11-09T00:00:00Z"), {
    start_date: "2026-08-01", end_date: "2026-09-01",
  });
  assert.equal(result.end_at_exclusive, "2026-08-31T17:00:00.000Z");
});

test("invalid, partial and out-of-window ranges fail instead of broadening", () => {
  const now = new Date("2026-11-09T00:00:00Z");
  for (const input of [
    { start_date: "2026-02-30", end_date: "2026-03-01" },
    { start_date: "2026-8-01", end_date: "2026-09-01" },
    { start_date: "2026-08-01" },
    { end_date: "2026-09-01" },
    { start_date: "2025-11-09", end_date: "2026-11-10" },
    { start_date: "2026-11-09", end_date: "2026-11-11" },
    { start_date: "2026-11-09", end_date: "2026-11-09" },
  ]) assert.throws(() => reportingWindow(now, input));
  assert.throws(() => reportingWindow(new Date("invalid")));
});
