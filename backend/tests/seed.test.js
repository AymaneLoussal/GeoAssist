import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../src/models/User.js";
import Intervention from "../src/models/Intervention.js";
import {
  aggregateGlobalStatistics,
  aggregateSectorStatistics,
  findNearbyInterventions,
  technicianHasActiveMission,
} from "../src/repositories/interventionRepository.js";

test("seed is repeatable and preserves unrelated records", async () => {
  assert.ok(process.env.TEST_MONGODB_URI);
  const uri = new URL(process.env.TEST_MONGODB_URI);
  uri.pathname = `/geoassist_seed_${randomUUID().replaceAll("-", "")}`;
  let connected = false;
  try {
    await mongoose.connect(uri.toString()); connected = true;
    await User.create({ nom: "Unrelated user", email: "unrelated@example.test", password: "unused", role: "client" });
    for (let run = 0; run < 2; run++) {
      const result = spawnSync(process.execPath, ["src/seed.js"], { env: { ...process.env, MONGODB_URI: uri.toString() }, encoding: "utf8" });
      assert.equal(result.status, 0, result.stderr);
    }
    assert.equal(await User.countDocuments(), 6);
    for (const [email, password, role] of [["client1@geoassist.test", "Client123!", "client"], ["client2@geoassist.test", "Client123!", "client"], ["tech1@geoassist.test", "Tech123!", "technicien"], ["tech2@geoassist.test", "Tech123!", "technicien"], ["tech3@geoassist.test", "Tech123!", "technicien"]]) {
      const user = await User.findOne({ email }).select("+password");
      assert.equal(user.role, role); assert.equal(await bcrypt.compare(password, user.password), true);
    }
    assert.equal(await mongoose.connection.db.collection("secteurs").countDocuments(), 3);
    assert.equal(await mongoose.connection.db.collection("sites").countDocuments(), 7);
    const interventions = await Intervention.find().lean();
    assert.equal(interventions.length, 15);
    assert.deepEqual(new Set(interventions.map((item) => item.statut)), new Set(["a_prendre_en_charge", "affectee", "en_cours", "terminee"]));
    assert.ok(interventions.every((item) => item.historiqueStatuts.length && item.historiqueStatuts.at(-1).statut === item.statut));
    assert.ok(await User.exists({ email: "unrelated@example.test" }));

    const freeTechnician = await User.findOne({ email: "tech1@geoassist.test" });
    assert.equal(freeTechnician.disponible, true);
    assert.ok(!(await technicianHasActiveMission(freeTechnician._id)));
    await Intervention.init();
    const within5Km = await findNearbyInterventions(freeTechnician.localisation, 5);
    assert.equal(within5Km.length, 5);
    assert.ok(within5Km.every((item) => item.distance <= 5));
    const within1Km = await findNearbyInterventions(freeTechnician.localisation, 1);
    assert.ok(within1Km.length > 0 && within1Km.length < 5);

    const client = await User.findOne({ email: "client1@geoassist.test" });
    const sectors = await aggregateSectorStatistics(client._id);
    const centre = sectors.find((item) => item.secteur.libelle === "Safi Centre");
    assert.equal(centre.moyenneMinutes, 60);
    const sud = sectors.find((item) => item.secteur.libelle === "Safi Sud");
    assert.equal(sud.secteur.actif, false); assert.equal(sud.terminees, 1);
    assert.equal((await aggregateGlobalStatistics(client._id)).total, 8);
  } finally {
    if (connected) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});
