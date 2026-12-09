import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import User from "../src/models/User.js";
import Secteur from "../src/models/Secteur.js";
import Site from "../src/models/Site.js";
import Intervention from "../src/models/Intervention.js";
import { lockSiteForIntervention } from "../src/services/interventionSiteService.js";

test("clients see the requested sectors and only their own sites", async () => {
  assert.ok(process.env.TEST_MONGODB_URI, "Set TEST_MONGODB_URI to a MongoDB replica set URI");
  const databaseName = `geoassist_sites_test_${randomUUID().replaceAll("-", "")}`;
  process.env.JWT_SECRET = randomUUID();
  let server;
  try {
    await mongoose.connect(process.env.TEST_MONGODB_URI, { dbName: databaseName });
    const client = await User.create({ nom: "Client One", email: "one@example.test", password: "unused", role: "client" });
    const other = await User.create({ nom: "Client Two", email: "two@example.test", password: "unused", role: "client" });
    const technician = await User.create({ nom: "Technicien", email: "tech@example.test", password: "unused", role: "technicien" });
    const active = await Secteur.create({ code: "ACT", libelle: "Active", actif: true });
    const inactive = await Secteur.create({ code: "INA", libelle: "Inactive", actif: false });
    const localisation = { type: "Point", coordinates: [-7.6, 33.5] };
    await Site.create([
      { nom: "Active site", adresse: "Adresse 1", client: client.id, secteur: active.id, localisation },
      { nom: "Inactive site", adresse: "Adresse 2", client: client.id, secteur: inactive.id, localisation },
      { nom: "Other site", adresse: "Adresse 3", client: other.id, secteur: active.id, localisation },
    ]);
    const { default: app } = await import("../src/app.js");
    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    const base = `http://127.0.0.1:${server.address().port}/api`;
    const token = (user) => jwt.sign({ userId: user.id }, process.env.JWT_SECRET);
    const get = (path, user) => fetch(base + path, { headers: user ? { Authorization: `Bearer ${token(user)}` } : {} });

    for (const path of ["/secteurs", "/sites"]) {
      assert.equal((await get(path)).status, 401);
      assert.equal((await get(path, technician)).status, 403);
    }
    const sectors = await (await get("/secteurs", client)).json();
    assert.deepEqual(sectors.map((sector) => sector.code), ["ACT"]);
    const activeSectors = await (await get("/secteurs?actif=true", client)).json();
    assert.deepEqual(activeSectors.map((sector) => sector.code), ["ACT"]);
    const inactiveSectors = await (await get("/secteurs?actif=false", client)).json();
    assert.deepEqual(inactiveSectors.map((sector) => sector.code), ["INA"]);
    assert.equal((await get("/secteurs?actif=invalid", client)).status, 400);
    const sites = await (await get("/sites", client)).json();
    assert.deepEqual(sites.map((site) => site.nom), ["Active site", "Inactive site"]);
    assert.equal(sites[1].secteur.actif, false);
    const otherSites = await (await get("/sites", other)).json();
    assert.deepEqual(otherSites.map((site) => site.nom), ["Other site"]);
    const post = (body, user) => fetch(base + "/sites", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(user ? { Authorization: `Bearer ${token(user)}` } : {}) },
      body: JSON.stringify(body),
    });
    const validSite = { nom: "Nouveau site", adresse: "Nouvelle adresse", secteur: active.id, localisation, client: other.id };
    assert.equal((await post(validSite)).status, 401);
    assert.equal((await post(validSite, technician)).status, 403);
    assert.equal((await post({}, client)).status, 400);
    assert.equal((await post({ ...validSite, nom: " " }, client)).status, 400);
    assert.equal((await post({ ...validSite, adresse: "x" }, client)).status, 400);
    assert.equal((await post({ ...validSite, secteur: "invalid" }, client)).status, 400);
    assert.equal((await post({ ...validSite, secteur: new mongoose.Types.ObjectId().toString() }, client)).status, 404);
    assert.equal((await post({ ...validSite, secteur: inactive.id }, client)).status, 400);
    for (const point of [{ type: "Point", coordinates: [181, 0] }, { type: "Point", coordinates: [0, 91] }, { type: "Point", coordinates: ["1", 2] }, { type: "LineString", coordinates: [0, 0] }, { type: "Point", coordinates: [0] }]) {
      assert.equal((await post({ ...validSite, localisation: point }, client)).status, 400);
    }
    const createdResponse = await post(validSite, client);
    assert.equal(createdResponse.status, 201);
    const created = await createdResponse.json();
    assert.equal(created.client, client.id);
    assert.deepEqual(created.localisation.coordinates, [-7.6, 33.5]);
    assert.equal((await Site.findById(created._id)).client.toString(), client.id);
    const patch = (id, body, user) => fetch(base + "/sites/" + id, {
      method: "PATCH", headers: { "Content-Type": "application/json", ...(user ? { Authorization: `Bearer ${token(user)}` } : {}) }, body: JSON.stringify(body),
    });
    assert.equal((await patch(created._id, { nom: "Modifié", localisation: { type: "Point", coordinates: [1, 2] } }, client)).status, 200);
    assert.equal((await patch(created._id, { nom: "Autre" }, other)).status, 404);
    assert.equal((await patch("invalid", { nom: "Autre" }, client)).status, 400);
    assert.equal((await patch(new mongoose.Types.ObjectId().toString(), { nom: "Autre" }, client)).status, 404);
    assert.equal((await patch(created._id, { secteur: inactive.id }, client)).status, 400);
    assert.equal((await patch(created._id, { secteur: new mongoose.Types.ObjectId().toString() }, client)).status, 404);
    assert.equal((await patch(created._id, { localisation: { type: "Point", coordinates: [200, 0] } }, client)).status, 400);
    assert.equal((await patch(created._id, { client: other.id }, client)).status, 400);
    assert.equal((await patch(created._id, { nom: "Autre" })).status, 401);
    assert.equal((await patch(created._id, { nom: "Autre" }, technician)).status, 403);
    await Intervention.create({ titre: "Panne test", description: "Description test", site: created._id, secteur: active.id, client: client.id, localisation });
    assert.equal((await patch(created._id, { nom: "Après intervention", adresse: "Adresse modifiée" }, client)).status, 200);
    assert.equal((await patch(created._id, { secteur: inactive.id }, client)).status, 409);
    assert.equal((await patch(created._id, { localisation }, client)).status, 409);
    const lockedSites = await (await get("/sites", client)).json();
    assert.equal(lockedSites.find((site) => site._id === created._id).hasInterventions, true);
    const raceSite = await Site.create({ nom: "Site concurrent", adresse: "Adresse concurrente", client: client.id, secteur: active.id, localisation });
    const session = await mongoose.startSession();
    try {
      const [updateResponse] = await Promise.all([
        patch(raceSite.id, { localisation: { type: "Point", coordinates: [3, 4] } }, client),
        session.withTransaction(async () => {
          const locked = await lockSiteForIntervention(raceSite.id, client.id, session);
          await Intervention.create([{ titre: "Panne concurrente", description: "Description concurrente", site: locked.id, secteur: locked.secteur, client: client.id, localisation: locked.localisation }], { session });
        }),
      ]);
      assert.ok([200, 409].includes(updateResponse.status));
      const savedSite = await Site.findById(raceSite.id);
      const intervention = await Intervention.findOne({ site: raceSite.id });
      assert.deepEqual(intervention.localisation.coordinates, savedSite.localisation.coordinates);
    } finally { await session.endSession(); }
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});
