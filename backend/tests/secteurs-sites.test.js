import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import User from "../src/models/User.js";
import Secteur from "../src/models/Secteur.js";
import Site from "../src/models/Site.js";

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
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});
