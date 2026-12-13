import test from "node:test";
import assert from "node:assert/strict";
import {
  isPlainObject,
  hasOnlyKeys,
  isTextBetween,
  isObjectIdString,
} from "../src/utils/validation.js";
import { isGeoJsonPoint } from "../src/models/geoPointSchema.js";
import { parseDay } from "../src/services/statistiquesService.js";

test("isPlainObject accepts JSON objects and query objects only", () => {
  assert.equal(isPlainObject({}), true);
  assert.equal(isPlainObject(Object.create(null)), true);
  assert.equal(isPlainObject(null), false);
  assert.equal(isPlainObject(undefined), false);
  assert.equal(isPlainObject([]), false);
  assert.equal(isPlainObject("text"), false);
  assert.equal(isPlainObject(new Date()), false);
});

test("hasOnlyKeys rejects unknown keys", () => {
  assert.equal(hasOnlyKeys({}, ["texte"]), true);
  assert.equal(hasOnlyKeys({ texte: "a" }, ["texte"]), true);
  assert.equal(hasOnlyKeys({ texte: "a", other: 1 }, ["texte"]), false);
});

test("isTextBetween measures trimmed text and accepts both limits", () => {
  assert.equal(isTextBetween("a", 1, 1000), true);
  assert.equal(isTextBetween("a".repeat(1000), 1, 1000), true);
  assert.equal(isTextBetween(`  ${"a".repeat(1000)}  `, 1, 1000), true);
  assert.equal(isTextBetween("a".repeat(1001), 1, 1000), false);
  assert.equal(isTextBetween("   ", 1, 1000), false);
  assert.equal(isTextBetween("", 1, 1000), false);
  assert.equal(isTextBetween(5, 1, 1000), false);
});

test("isObjectIdString requires a string id", () => {
  assert.equal(isObjectIdString("627000000000000000000011"), true);
  assert.equal(isObjectIdString("abc"), false);
  assert.equal(isObjectIdString(123), false);
});

test("isGeoJsonPoint checks type, coordinate count and bounds", () => {
  assert.equal(isGeoJsonPoint({ type: "Point", coordinates: [180, 90] }), true);
  assert.equal(isGeoJsonPoint({ type: "Point", coordinates: [-180, -90] }), true);
  assert.equal(isGeoJsonPoint({ type: "Point", coordinates: [181, 0] }), false);
  assert.equal(isGeoJsonPoint({ type: "Point", coordinates: [0, -91] }), false);
  assert.equal(isGeoJsonPoint({ type: "Point", coordinates: [0, 0, 0] }), false);
  assert.equal(isGeoJsonPoint({ type: "Point", coordinates: ["0", "0"] }), false);
  assert.equal(isGeoJsonPoint({ type: "Polygon", coordinates: [0, 0] }), false);
  assert.equal(isGeoJsonPoint(null), false);
});

test("parseDay accepts real calendar days only", () => {
  assert.equal(parseDay("2024-02-29").toISOString(), "2024-02-29T00:00:00.000Z");
  assert.equal(parseDay("2026-12-31").toISOString(), "2026-12-31T00:00:00.000Z");
  assert.equal(parseDay("2026-02-29"), null);
  assert.equal(parseDay("2026-02-30"), null);
  assert.equal(parseDay("2026-13-01"), null);
  assert.equal(parseDay("2026-1-1"), null);
  assert.equal(parseDay(""), null);
  assert.equal(parseDay(["2026-01-01"]), null);
});
