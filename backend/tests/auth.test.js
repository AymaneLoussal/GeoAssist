import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../src/models/User.js";
import Secteur from "../src/models/Secteur.js";
import Site from "../src/models/Site.js";
import Intervention from "../src/models/Intervention.js";

test("models, indexes and authentication against an isolated database", async () => {
  assert.ok(process.env.TEST_MONGODB_URI, "Set TEST_MONGODB_URI to a MongoDB replica set URI");
  const databaseName = `geoassist_test_${randomUUID().replaceAll("-", "")}`;
  process.env.JWT_SECRET = randomUUID();
  let server;

  try {
    await mongoose.connect(process.env.TEST_MONGODB_URI, { dbName: databaseName });
    const hello = await mongoose.connection.db.admin().command({ hello: 1 });
    assert.equal(hello.setName, "rs0");
    assert.equal(hello.isWritablePrimary, true);

    for (const model of [User, Secteur, Site, Intervention]) await model.init();
    const userIndexes = await User.collection.indexes();
    const secteurIndexes = await Secteur.collection.indexes();
    const siteIndexes = await Site.collection.indexes();
    const interventionIndexes = await Intervention.collection.indexes();
    assert.ok(userIndexes.some((index) => index.key.email === 1 && index.unique));
    assert.ok(secteurIndexes.some((index) => index.key.code === 1 && index.unique));
    assert.ok(siteIndexes.some((index) => index.key.client === 1));
    assert.ok(siteIndexes.some((index) => index.key.secteur === 1));
    assert.ok(interventionIndexes.some((index) => index.key.localisation === "2dsphere"));
    assert.ok(interventionIndexes.some((index) => index.key.technicien === 1 && index.unique && index.partialFilterExpression));
    assert.ok(interventionIndexes.some((index) => index.key.client === 1 && index.key.createdAt === -1));
    assert.ok(interventionIndexes.some((index) => index.key.statut === 1 && index.key.secteur === 1));

    const password = "test-password";
    const hashedPassword = await bcrypt.hash(password, 10);
    const client = await User.create({ nom: "Test Client", email: "client@example.test", password: hashedPassword, role: "client" });
    await User.create({ nom: "Test Technicien", email: "technicien@example.test", password: hashedPassword, role: "technicien" });
    await assert.rejects(User.create({ nom: "Duplicate", email: "CLIENT@example.test", password: hashedPassword, role: "client" }), { code: 11000 });

    const { default: app } = await import("../src/app.js");
    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    const base = `http://127.0.0.1:${server.address().port}/api`;
    const request = (path, options) => fetch(base + path, options);
    const login = (email, passwordValue) => request("/auth/login", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: passwordValue }),
    });
    assert.equal((await request("/health")).status, 200);
    for (const [email, role] of [[" CLIENT@example.test ", "client"], ["technicien@example.test", "technicien"]]) {
      const response = await login(email, password);
      assert.equal(response.status, 200);
      const data = await response.json();
      assert.equal(data.user.role, role);
      assert.equal(data.user.password, undefined);
      const me = await request("/auth/me", { headers: { Authorization: `Bearer ${data.token}` } });
      assert.equal(me.status, 200);
      assert.equal((await me.json()).user.role, role);
    }
    assert.equal((await login("client@example.test", "incorrect")).status, 401);
    assert.equal((await login("missing@example.test", password)).status, 401);
    assert.equal((await login("invalid", password)).status, 400);
    assert.equal((await request("/auth/me")).status, 401);
    assert.equal((await request("/auth/me", { headers: { Authorization: "Bearer invalid" } })).status, 401);
    const expired = jwt.sign({ userId: client.id }, process.env.JWT_SECRET, { expiresIn: -1 });
    assert.equal((await request("/auth/me", { headers: { Authorization: `Bearer ${expired}` } })).status, 401);
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});
