import assert from "node:assert/strict";
import test from "node:test";
import { dashboardMonths } from "./admin-dashboard.js";

test("dashboard periods cover six UTC calendar months across year boundaries", () => {
  const periods = dashboardMonths(new Date("2026-01-31T23:59:59Z"));

  assert.equal(periods.length, 6);
  assert.equal(periods[0]?.start.toISOString(), "2025-08-01T00:00:00.000Z");
  assert.equal(periods[5]?.start.toISOString(), "2026-01-01T00:00:00.000Z");
  assert.equal(periods[5]?.end.toISOString(), "2026-02-01T00:00:00.000Z");
  for (let index = 1; index < periods.length; index++) {
    assert.equal(periods[index - 1]?.end.getTime(), periods[index]?.start.getTime());
  }
});
