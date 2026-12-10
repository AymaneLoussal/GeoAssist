import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../src/models/User.js";
import Intervention from "../src/models/Intervention.js";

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
    assert.equal(await User.countDocuments(), 5);
    for (const [email, password, role] of [["client1@geoassist.test", "Client123!", "client"], ["client2@geoassist.test", "Client123!", "client"], ["tech1@geoassist.test", "Tech123!", "technicien"], ["tech2@geoassist.test", "Tech123!", "technicien"]]) {
      const user = await User.findOne({ email }).select("+password");
      assert.equal(user.role, role); assert.equal(await bcrypt.compare(password, user.password), true);
    }
    assert.equal(await mongoose.connection.db.collection("secteurs").countDocuments(), 3);
    assert.equal(await mongoose.connection.db.collection("sites").countDocuments(), 6);
    const interventions = await Intervention.find().lean();
    assert.equal(interventions.length, 10);
    assert.deepEqual(new Set(interventions.map((item) => item.statut)), new Set(["a_prendre_en_charge", "affectee", "en_cours", "terminee"]));
    assert.ok(interventions.every((item) => item.historiqueStatuts.length && item.historiqueStatuts.at(-1).statut === item.statut));
    assert.ok(await User.exists({ email: "unrelated@example.test" }));
  } finally {
    if (connected) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});
