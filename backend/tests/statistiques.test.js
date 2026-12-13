import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import User from "../src/models/User.js";
import Secteur from "../src/models/Secteur.js";
import Site from "../src/models/Site.js";
import Intervention from "../src/models/Intervention.js";

test("sector statistics isolate clients and average only closed interventions", async () => {
  assert.ok(process.env.TEST_MONGODB_URI); process.env.JWT_SECRET = randomUUID(); let server;
  try {
    await mongoose.connect(process.env.TEST_MONGODB_URI, { dbName: `geoassist_statistics_${randomUUID().replaceAll("-", "")}` });
    const client = await User.create({ nom: "Client test", email: "one@example.test", password: "unused", role: "client" });
    const other = await User.create({ nom: "Autre client", email: "two@example.test", password: "unused", role: "client" });
    const tech = await User.create({ nom: "Technicien test", email: "tech@example.test", password: "unused", role: "technicien" });
    const sector = await Secteur.create({ code: "OLD", libelle: "Ancien", actif: false });
    const openSector = await Secteur.create({ code: "OPEN", libelle: "Ouvert", actif: true });
    const point = { type: "Point", coordinates: [-9.2, 32.3] };
    const site = await Site.create({ nom: "Site test", adresse: "Adresse test", client: client.id, secteur: sector.id, localisation: point });
    const start = new Date("2026-01-01T09:00:00Z");
    const make = (owner, secteur, status, minutes) => ({ titre: "Panne test", description: "Description", client: owner._id, site: site._id, secteur: secteur._id, localisation: point, statut: status, createdAt: start, closedAt: minutes === null ? null : new Date(start.getTime() + minutes * 60000) });
    await Intervention.collection.insertMany([make(client, sector, "terminee", 30), make(client, sector, "terminee", 90), make(client, sector, "a_prendre_en_charge", null), make(client, openSector, "a_prendre_en_charge", null), make(other, sector, "terminee", 300)]);
    const { default: app } = await import("../src/app.js"); server = app.listen(0, "127.0.0.1"); await new Promise((resolve) => server.once("listening", resolve));
    const get = (user, query = "") => fetch(`http://127.0.0.1:${server.address().port}/api/statistiques/secteurs${query}`, { headers: { Authorization: `Bearer ${jwt.sign({ userId: user.id }, process.env.JWT_SECRET)}` } });
    assert.equal((await get(tech)).status, 403);
    assert.equal((await get(client, "?debut=invalid")).status, 400);
    assert.equal((await get(client, "?debut=2026-02-01&fin=2026-01-01")).status, 400);
    const { secteurs: results, global } = await (await get(client, "?debut=2026-01-01&fin=2026-01-01")).json();
    const old = results.find((item) => item.secteur.libelle === "Ancien");
    assert.equal(old.secteur.actif, false); assert.equal(old.total, 3); assert.equal(old.terminees, 2); assert.equal(old.moyenneMinutes, 60);
    assert.equal(results.find((item) => item.secteur.libelle === "Ouvert").moyenneMinutes, null);
    assert.deepEqual(global, { total: 4, terminees: 2, moyenneMinutes: 60 });
    assert.deepEqual(await (await get(client, "?debut=2026-01-02")).json(), { secteurs: [], global: { total: 0, terminees: 0, moyenneMinutes: null } });

    const weighted = await User.create({ nom: "Client pondéré", email: "three@example.test", password: "unused", role: "client" });
    const closedWithoutDate = { ...make(weighted, sector, "terminee", null) };
    await Intervention.collection.insertMany([
      ...Array.from({ length: 2 }, () => make(weighted, sector, "terminee", 30)),
      ...Array.from({ length: 8 }, () => make(weighted, openSector, "terminee", 90)),
      closedWithoutDate,
      make(weighted, sector, "en_cours", 10),
    ]);
    const weightedGlobal = (await (await get(weighted, "?debut=2026-01-01&fin=2026-01-01")).json()).global;
    assert.deepEqual(weightedGlobal, { total: 12, terminees: 11, moyenneMinutes: 78 });
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});
