import test from "node:test";
import assert from "node:assert/strict";
import { prepareAssignment, previousStatusFor } from "../src/services/interventionService.js";

test("available technician prepares assignment and actor history", () => {
  const date = new Date("2026-01-01T10:00:00Z");
  const technician = { _id: "technician", disponible: true, localisation: { type: "Point", coordinates: [0, 0] } };
  assert.deepEqual(prepareAssignment(technician, false, date), { statut: "affectee", technicien: "technician", history: { statut: "affectee", acteur: "technician", date } });
});

for (const [name, technician, active] of [
  ["unavailable", { disponible: false, localisation: {} }, false],
  ["without a position", { disponible: true }, false],
  ["already busy", { disponible: true, localisation: {} }, true],
]) {
  test(`assignment refuses a technician who is ${name}`, () => assert.equal(prepareAssignment(technician, active), null));
}

test("completion requires a previously started mission", () => {
  assert.equal(previousStatusFor("terminee"), "en_cours");
  assert.equal(previousStatusFor("en_cours"), "affectee");
  assert.equal(previousStatusFor("affectee"), null);
});
