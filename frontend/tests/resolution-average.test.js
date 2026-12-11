import test from "node:test";
import assert from "node:assert/strict";
import { resolutionAverage } from "../src/services/resolutionAverage.js";

test("overall resolution time weights each measured intervention and respects the reporting period", () => {
  const intervention = (minutes, statut = "terminee") => ({
    statut,
    createdAt: "2026-01-10T00:00:00.000Z",
    closedAt: minutes === null ? null : new Date(Date.parse("2026-01-10T00:00:00.000Z") + minutes * 60000).toISOString(),
  });
  const items = [...Array(2).fill(intervention(30)), ...Array(8).fill(intervention(90)), intervention(null), intervention(10, "en_cours")];
  assert.equal(resolutionAverage(items, "2026-01-10", "2026-01-10"), 78);
  assert.equal(resolutionAverage(items, "2026-01-11", "2026-01-12"), null);
});
