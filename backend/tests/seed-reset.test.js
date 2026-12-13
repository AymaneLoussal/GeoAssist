import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import mongoose from "mongoose";
import User from "../src/models/User.js";
import Site from "../src/models/Site.js";
import Intervention from "../src/models/Intervention.js";

test("seed:reset deletes only demo records and only with --confirm", async () => {
  assert.ok(process.env.TEST_MONGODB_URI);
  const uri = new URL(process.env.TEST_MONGODB_URI);
  uri.pathname = `/geoassist_seed_reset_${randomUUID().replaceAll("-", "")}`;
  const run = (script, args = []) => spawnSync(process.execPath, [script, ...args], { env: { ...process.env, MONGODB_URI: uri.toString() }, encoding: "utf8" });
  const counts = async () => Promise.all(["users", "secteurs", "sites", "interventions"].map((name) => mongoose.connection.db.collection(name).countDocuments()));
  let connected = false;
  try {
    await mongoose.connect(uri.toString()); connected = true;
    const unrelated = await User.create({ nom: "Unrelated user", email: "unrelated@example.test", password: "unused", role: "client" });
    assert.equal(run("src/seed.js").status, 0);
    assert.deepEqual(await counts(), [6, 3, 7, 15]);

    const dryRun = run("src/seedReset.js");
    assert.equal(dryRun.status, 0, dryRun.stderr);
    assert.match(dryRun.stdout, /Dry run: nothing was deleted/);
    assert.deepEqual(await counts(), [6, 3, 7, 15]);

    const demoSite = await Site.findById("627000000000000000000021").lean();
    const blocking = await Intervention.collection.insertOne({ titre: "Panne réelle", description: "Créée hors démo", client: unrelated._id, site: demoSite._id, secteur: demoSite.secteur, localisation: demoSite.localisation, statut: "a_prendre_en_charge", technicien: null, historiqueStatuts: [] });
    const refused = run("src/seedReset.js", ["--confirm"]);
    assert.equal(refused.status, 1);
    assert.match(refused.stderr, /Panne réelle/);
    assert.deepEqual(await counts(), [6, 3, 7, 16]);

    await Intervention.collection.deleteOne({ _id: blocking.insertedId });
    const confirmed = run("src/seedReset.js", ["--confirm"]);
    assert.equal(confirmed.status, 0, confirmed.stderr);
    assert.deepEqual(await counts(), [1, 0, 0, 0]);
    assert.ok(await User.exists({ _id: unrelated._id }));

    assert.equal(run("src/seed.js").status, 0);
    assert.deepEqual(await counts(), [6, 3, 7, 15]);
  } finally {
    if (connected) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});
