import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import User from "../src/models/User.js";
import Secteur from "../src/models/Secteur.js";
import Site from "../src/models/Site.js";
import Intervention from "../src/models/Intervention.js";

test("assignment rechecks distance and serializes competing requests", async () => {
  assert.ok(process.env.TEST_MONGODB_URI);
  process.env.JWT_SECRET = randomUUID();
  let server;
  try {
    await mongoose.connect(process.env.TEST_MONGODB_URI, { dbName: `geoassist_assignment_${randomUUID().replaceAll("-", "")}` });
    await Intervention.init();
    const point = { type: "Point", coordinates: [-9.2, 32.3] };
    const client = await User.create({ nom: "Client test", email: "c@example.test", password: "unused", role: "client" });
    const tech1 = await User.create({ nom: "Technicien un", email: "t1@example.test", password: "unused", role: "technicien", disponible: true, localisation: point });
    const tech2 = await User.create({ nom: "Technicien deux", email: "t2@example.test", password: "unused", role: "technicien", disponible: true, localisation: point });
    const secteur = await Secteur.create({ code: "ASS", libelle: "Secteur", actif: true });
    const site = await Site.create({ nom: "Site test", adresse: "Adresse test", client: client._id, secteur: secteur._id, localisation: point });
    const make = () => Intervention.create({ titre: "Panne test", description: "Description test", client: client._id, site: site._id, secteur: secteur._id, localisation: point, historiqueStatuts: [{ statut: "a_prendre_en_charge", acteur: client._id }] });
    const { default: app } = await import("../src/app.js");
    server = app.listen(0, "127.0.0.1"); await new Promise((resolve) => server.once("listening", resolve));
    const base = `http://127.0.0.1:${server.address().port}/api`;
    const take = (intervention, user, rayon = 1) => fetch(`${base}/interventions/${intervention.id}/prise-en-charge`, { method: "PATCH", headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwt.sign({ userId: user.id }, process.env.JWT_SECRET)}` }, body: JSON.stringify({ rayon }) });
    const first = await make();
    assert.equal((await take(first, client)).status, 403);
    assert.equal((await take(first, tech1, 0.09)).status, 400);
    const search = await fetch(`${base}/interventions/proches?rayon=50`, { headers: { Authorization: `Bearer ${jwt.sign({ userId: tech1.id }, process.env.JWT_SECRET)}` } });
    assert.equal((await search.json()).length, 1);
    await User.updateOne({ _id: tech1._id }, { $set: { localisation: { type: "Point", coordinates: [0, 0] } } });
    assert.equal((await take(first, tech1, 50)).status, 409);
    await User.updateOne({ _id: tech1._id }, { $set: { localisation: point } });
    const sameIntervention = await Promise.all([take(first, tech1), take(first, tech2)]);
    assert.deepEqual(sameIntervention.map((response) => response.status).sort(), [200, 409]);
    const saved = await Intervention.findById(first.id);
    assert.equal(saved.historiqueStatuts.filter((item) => item.statut === "affectee").length, 1);
    await Intervention.updateOne({ _id: first._id }, { $set: { statut: "terminee" } });
    const second = await make(); const third = await make();
    const sameTechnician = await Promise.all([take(second, tech1), take(third, tech1)]);
    assert.deepEqual(sameTechnician.map((response) => response.status).sort(), [200, 409]);
    assert.equal(await Intervention.countDocuments({ technicien: tech1._id, statut: "affectee" }), 1);
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});
