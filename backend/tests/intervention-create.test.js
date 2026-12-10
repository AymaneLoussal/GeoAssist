import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import User from "../src/models/User.js";
import Secteur from "../src/models/Secteur.js";
import Site from "../src/models/Site.js";
import Intervention from "../src/models/Intervention.js";

test("reporting a breakdown validates ownership and preserves transaction consistency", async () => {
  assert.ok(process.env.TEST_MONGODB_URI, "Set TEST_MONGODB_URI to a MongoDB replica set URI");
  process.env.JWT_SECRET = randomUUID();
  let server;
  try {
    await mongoose.connect(process.env.TEST_MONGODB_URI, { dbName: `geoassist_intervention_${randomUUID().replaceAll("-", "")}` });
    const client = await User.create({ nom: "Client Test", email: "client@example.test", password: "unused", role: "client" });
    const other = await User.create({ nom: "Autre Client", email: "other@example.test", password: "unused", role: "client" });
    const technician = await User.create({ nom: "Technicien", email: "tech@example.test", password: "unused", role: "technicien" });
    const active = await Secteur.create({ code: "ACT", libelle: "Actif", actif: true });
    const inactive = await Secteur.create({ code: "INA", libelle: "Inactif", actif: false });
    const point = { type: "Point", coordinates: [-9.2, 32.3] };
    const site = await Site.create({ nom: "Site actif", adresse: "Adresse test", client: client.id, secteur: active.id, localisation: point });
    const inactiveSite = await Site.create({ nom: "Site inactif", adresse: "Adresse test", client: client.id, secteur: inactive.id, localisation: point });
    const { default: app } = await import("../src/app.js");
    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    const base = `http://127.0.0.1:${server.address().port}/api`;
    const request = (path, method, body, user) => fetch(base + path, { method, headers: { "Content-Type": "application/json", ...(user ? { Authorization: `Bearer ${jwt.sign({ userId: user.id }, process.env.JWT_SECRET)}` } : {}) }, body: JSON.stringify(body) });
    const valid = { titre: "Panne réseau", description: "La connexion est interrompue", site: site.id };
    const position = { localisation: { type: "Point", coordinates: [-9.2, 32.3] } };
    assert.equal((await request("/techniciens/me/position", "PATCH", position, client)).status, 403);
    assert.equal((await request("/techniciens/me/position", "PATCH", { localisation: { type: "Point", coordinates: [181, 0] } }, technician)).status, 400);
    assert.equal((await request("/techniciens/me/disponibilite", "PATCH", { disponible: "true" }, technician)).status, 400);
    const positionResult = await (await request("/techniciens/me/position", "PATCH", position, technician)).json();
    assert.deepEqual(positionResult.localisation.coordinates, position.localisation.coordinates);
    assert.ok(!Number.isNaN(Date.parse(positionResult.positionUpdatedAt)));
    assert.equal((await (await request("/techniciens/me/disponibilite", "PATCH", { disponible: true }, technician)).json()).disponible, true);
    const post = (body, user = client) => request("/interventions", "POST", body, user);
    assert.equal((await request("/interventions", "POST", valid)).status, 401);
    assert.equal((await post(valid, technician)).status, 403);
    assert.equal((await post(valid, other)).status, 404);
    for (const body of [{}, { ...valid, site: "invalid" }, { ...valid, titre: "x" }, { ...valid, description: "x" }, { ...valid, client: other.id }, { ...valid, statut: "terminee" }]) assert.equal((await post(body)).status, 400);
    const version = inactiveSite.__v;
    assert.equal((await post({ ...valid, site: inactiveSite.id })).status, 400);
    assert.equal((await Site.findById(inactiveSite.id)).__v, version);
    assert.equal(await Intervention.countDocuments({ site: inactiveSite.id }), 0);
    const response = await post(valid);
    assert.equal(response.status, 201);
    const result = await response.json();
    assert.equal(result.client, client.id);
    assert.equal(result.secteur, active.id);
    assert.deepEqual(result.localisation.coordinates, point.coordinates);
    assert.equal(result.statut, "a_prendre_en_charge");
    assert.equal(result.technicien, null);
    assert.equal(result.closedAt, null);
    assert.equal(result.historiqueStatuts.length, 1);
    assert.equal(result.historiqueStatuts[0].acteur, client.id);
    assert.equal(result.historiqueStatuts[0].statut, result.statut);
    assert.ok(!Number.isNaN(Date.parse(result.historiqueStatuts[0].date)));
    const get = (path, user) => fetch(base + path, { headers: user ? { Authorization: `Bearer ${jwt.sign({ userId: user.id }, process.env.JWT_SECRET)}` } : {} });
    assert.equal((await get("/interventions")).status, 401);
    const ownList = await (await get(`/interventions?statut=a_prendre_en_charge&secteur=${active.id}`, client)).json();
    assert.equal(ownList.length, 1);
    assert.equal(ownList[0]._id, result._id);
    assert.equal((await (await get(`/interventions?statut=terminee&secteur=${active.id}`, client)).json()).length, 0);
    assert.equal((await (await get("/interventions", other)).json()).length, 0);
    assert.equal((await (await get("/interventions", technician)).json()).length, 0);
    assert.equal((await get(`/interventions/${result._id}`, other)).status, 404);
    assert.equal((await get(`/interventions/${result._id}`, technician)).status, 404);
    const detail = await (await get(`/interventions/${result._id}`, client)).json();
    assert.equal(detail.site.nom, "Site actif");
    assert.equal(detail.historiqueStatuts[0].acteur.nom, "Client Test");
    assert.equal((await get("/interventions?statut=invalid", client)).status, 400);
    assert.equal((await get("/interventions?secteur=invalid", client)).status, 400);
    await Intervention.init();
    assert.equal((await get("/interventions/proches?rayon=0.09", technician)).status, 400);
    assert.equal((await get("/interventions/proches?rayon=50.01", technician)).status, 400);
    assert.equal((await get("/interventions/proches?rayon=1", client)).status, 403);
    const nearby = await (await get("/interventions/proches?rayon=0.1", technician)).json();
    assert.equal(nearby.length, 1);
    assert.equal(nearby[0]._id, result._id);
    assert.ok(nearby[0].distance < 0.001);
    assert.equal((await get("/interventions/proches?rayon=50", technician)).status, 200);
    for (let i = 1; i <= 6; i++) {
      await Intervention.create({ titre: `Panne ${i}`, description: "Description test", site: site.id, secteur: active.id, client: client.id, localisation: { type: "Point", coordinates: [-9.2 + i * 0.001, 32.3] } });
    }
    const nearbyMany = await (await get("/interventions/proches?rayon=50", technician)).json();
    assert.equal(nearbyMany.length, 5);
    assert.ok(nearbyMany.every((item, index) => index === 0 || item.distance >= nearbyMany[index - 1].distance));
    assert.equal((await (await get("/interventions/proches?rayon=0.1", technician)).json()).length, 2);
    await request("/techniciens/me/disponibilite", "PATCH", { disponible: false }, technician);
    assert.equal((await get("/interventions/proches?rayon=1", technician)).status, 409);
    const raceSite = await Site.create({ nom: "Site concurrent", adresse: "Adresse concurrente", client: client.id, secteur: active.id, localisation: point });
    const [report, update] = await Promise.all([
      post({ ...valid, site: raceSite.id }),
      request(`/sites/${raceSite.id}`, "PATCH", { localisation: { type: "Point", coordinates: [1, 2] } }, client),
    ]);
    assert.equal(report.status, 201);
    assert.ok([200, 409].includes(update.status));
    const finalSite = await Site.findById(raceSite.id);
    const intervention = await Intervention.findOne({ site: raceSite.id });
    assert.deepEqual(intervention.localisation.coordinates, finalSite.localisation.coordinates);
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});
