import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import { chromium } from "playwright-core";
import { createServer } from "vite";

const requireBackend = createRequire(new URL("../../backend/package.json", import.meta.url));
const mongoose = requireBackend("mongoose");
const bcrypt = requireBackend("bcryptjs");

test("client sites, active sectors and page states", async () => {
  assert.ok(process.env.TEST_MONGODB_URI, "Set TEST_MONGODB_URI to a MongoDB replica set URI");
  const browserPath = process.env.BROWSER_PATH || [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  ].find(existsSync);
  assert.ok(browserPath && existsSync(browserPath), "Set BROWSER_PATH to Chrome or Edge");
  const databaseName = `geoassist_sites_browser_${randomUUID().replaceAll("-", "")}`;
  process.env.JWT_SECRET = randomUUID();
  let api;
  let vite;
  let browser;

  try {
    await mongoose.connect(process.env.TEST_MONGODB_URI, { dbName: databaseName });
    const { default: User } = await import("../../backend/src/models/User.js");
    const { default: Secteur } = await import("../../backend/src/models/Secteur.js");
    const { default: Site } = await import("../../backend/src/models/Site.js");
    const { default: Intervention } = await import("../../backend/src/models/Intervention.js");
    const password = "test-password";
    const hash = await bcrypt.hash(password, 10);
    const client = await User.create({ nom: "Premier client", email: "one@example.test", password: hash, role: "client" });
    const other = await User.create({ nom: "Autre client", email: "two@example.test", password: hash, role: "client" });
    const empty = await User.create({ nom: "Client vide", email: "empty@example.test", password: hash, role: "client" });
    const active = await Secteur.create({ code: "ACT", libelle: "Secteur actif", actif: true });
    const inactive = await Secteur.create({ code: "INA", libelle: "Ancien secteur", actif: false });
    const localisation = { type: "Point", coordinates: [-7.6, 33.5] };
    await Site.create([
      { nom: "Site principal", adresse: "Adresse principale", secteur: active.id, client: client.id, localisation },
      { nom: "Ancien site", adresse: "Ancienne adresse", secteur: inactive.id, client: client.id, localisation },
      { nom: "Site privé", adresse: "Adresse privée", secteur: active.id, client: other.id, localisation },
    ]);
    const lockedSite = await Site.findOne({ nom: "Ancien site" });
    await Intervention.create({ titre: "Panne test", description: "Description test", site: lockedSite.id, secteur: inactive.id, client: client.id, localisation });
    const { default: app } = await import("../../backend/src/app.js");
    api = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => api.once("listening", resolve));
    vite = await createServer({ server: { host: "127.0.0.1", port: 0, proxy: { "/api": { target: `http://127.0.0.1:${api.address().port}`, changeOrigin: true } } } });
    await vite.listen();
    const base = `http://127.0.0.1:${vite.httpServer.address().port}`;
    browser = await chromium.launch({ executablePath: browserPath, headless: true });
    const page = await browser.newPage({ viewport: { width: 375, height: 800 } });
    await page.goto(`${base}/client/sites`);
    await page.waitForURL("**/login");
    await page.locator("#email").fill("one@example.test");
    await page.locator("#password").fill(password);
    await page.getByRole("button", { name: "Se connecter" }).click();
    await page.waitForURL("**/client");
    await page.getByRole("link", { name: "Mes sites", exact: true }).click();
    await page.getByRole("heading", { name: "Site principal", exact: true }).waitFor();
    assert.equal(await page.getByText("Adresse principale").count(), 1);
    assert.equal(await page.getByText("Ancien site").count(), 1);
    assert.equal(await page.getByText("Ancien secteur", { exact: false }).count(), 1);
    assert.equal(await page.getByText("(inactif)").count(), 1);
    assert.equal(await page.getByText("Site privé").count(), 0);
    const oldCard = page.locator("li").filter({ has: page.getByRole("heading", { name: "Ancien site" }) });
    await oldCard.getByRole("button", { name: "Modifier" }).click();
    const editForm = page.locator("form");
    assert.equal(await editForm.getByLabel("Secteur").isDisabled(), true);
    await page.getByText("Position figée après signalement").waitFor();
    await editForm.getByLabel("Nom", { exact: true }).fill("Ancien site modifié");
    await editForm.getByRole("button", { name: "Enregistrer" }).click();
    await page.getByText("Site modifié avec succès.").waitFor();
    await page.getByRole("heading", { name: "Ancien site modifié" }).waitFor();
    const activeCard = page.locator("li").filter({ has: page.getByRole("heading", { name: "Site principal" }) });
    await activeCard.getByRole("button", { name: "Modifier" }).click();
    assert.equal(await page.locator("form").getByLabel("Secteur").isEnabled(), true);
    await page.locator("form").getByLabel("Adresse").fill("Adresse actualisée");
    await page.locator("form").getByRole("button", { name: "Enregistrer" }).click();
    await page.getByText("Adresse actualisée").waitFor();
    const sectorSection = page.locator("section").filter({ has: page.getByRole("heading", { name: "Secteurs actifs" }) });
    assert.equal(await sectorSection.getByText("Secteur actif").count(), 1);
    assert.equal(await sectorSection.getByText("Ancien secteur").count(), 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);

    const form = page.locator("form");
    assert.equal(await form.getByRole("option", { name: "Ancien secteur" }).count(), 0);
    await form.getByRole("button", { name: "Créer le site" }).click();
    await form.getByRole("alert").waitFor();
    await form.getByLabel("Nom", { exact: true }).fill("Nouveau site");
    await form.getByLabel("Adresse").fill("Nouvelle adresse");
    await form.getByLabel("Secteur").selectOption({ label: "Secteur actif" });
    await page.locator(".leaflet-container").click({ position: { x: 100, y: 100 } });
    await page.getByText("Latitude :", { exact: false }).waitFor();
    await page.route("**/api/sites", (route) => route.fulfill({ status: 400, contentType: "application/json", body: '{"message":"Secteur is inactive"}' }));
    await form.getByRole("button", { name: "Créer le site" }).click();
    await form.getByText("Secteur is inactive").waitFor();
    await page.unroute("**/api/sites");
    let createdBody;
    await page.route("**/api/sites", async (route) => {
      if (route.request().method() === "POST") createdBody = route.request().postDataJSON();
      await route.continue();
    });
    await form.getByRole("button", { name: "Créer le site" }).click();
    await page.getByText("Site créé avec succès.").waitFor();
    await page.getByRole("heading", { name: "Nouveau site" }).waitFor();
    assert.equal(createdBody.localisation.type, "Point");
    assert.ok(createdBody.localisation.coordinates[0] < 0);
    assert.ok(createdBody.localisation.coordinates[1] > 0);
    await page.unroute("**/api/sites");

    await page.getByRole("link", { name: "Signaler une panne" }).click();
    await page.getByRole("option", { name: "Site principal" }).waitFor({ state: "attached" });
    assert.equal(await page.getByRole("option", { name: "Ancien site modifié" }).count(), 0);
    assert.equal(await page.getByRole("option", { name: "Site privé" }).count(), 0);
    await page.getByRole("button", { name: "Envoyer le signalement" }).click();
    await page.getByRole("alert").waitFor();
    await page.getByLabel("Site", { exact: true }).selectOption({ label: "Site principal" });
    await page.getByText("Adresse actualisée — Secteur actif").waitFor();
    await page.getByLabel("Titre").fill("Panne réseau");
    await page.getByLabel("Description").fill("La connexion est interrompue.");
    await page.route("**/api/interventions", (route) => route.fulfill({ status: 400, contentType: "application/json", body: "{}" }));
    await page.getByRole("button", { name: "Envoyer le signalement" }).click();
    await page.getByText("Impossible d'envoyer le signalement.", { exact: false }).waitFor();
    await page.unroute("**/api/interventions");
    await page.getByRole("button", { name: "Envoyer le signalement" }).click();
    await page.getByText("Votre signalement a été envoyé.").waitFor();
    const createdReport = await Intervention.findOne({ titre: "Panne réseau" });
    assert.equal(createdReport.client.toString(), client.id);
    assert.equal(createdReport.historiqueStatuts.length, 1);
    await page.getByRole("link", { name: "Mes signalements" }).click();
    await page.getByRole("button", { name: "Panne réseau" }).click();
    await page.getByText("Site : Site principal", { exact: false }).waitFor();
    await page.getByText("Historique", { exact: true }).waitFor();
    await page.getByLabel("Observation", { exact: true }).fill("Note du client");
    await page.getByRole("button", { name: "Ajouter", exact: true }).click();
    await page.getByText("Note du client", { exact: false }).waitFor();
    await page.getByLabel("Statut", { exact: true }).selectOption("terminee");
    await page.getByText("Aucun signalement.").waitFor();
    await page.locator(".leaflet-container").waitFor();
    await page.locator(".leaflet-container .leaflet-interactive").first().waitFor();
    await page.getByLabel("Statut", { exact: true }).selectOption("a_prendre_en_charge");
    await page.getByLabel("Secteur", { exact: true }).selectOption({ label: "Secteur actif" });
    await page.getByRole("button", { name: "Panne réseau" }).waitFor();
    await page.getByRole("link", { name: "Mes sites", exact: true }).click();
    await page.getByRole("heading", { name: "Site principal", exact: true }).waitFor();

    await page.route("**/api/sites", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 500));
      await route.continue();
    });
    await page.reload();
    await page.getByRole("status").filter({ hasText: "Chargement" }).waitFor();
    await page.getByText("Site principal").waitFor();
    await page.unroute("**/api/sites");
    await page.route("**/api/sites", (route) => route.fulfill({ status: 500, contentType: "application/json", body: '{}' }));
    await page.reload();
    await page.getByRole("alert").waitFor();
    await page.unroute("**/api/sites");
    await page.route("**/api/statistiques/secteurs?*", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ secteurs: [{ secteur: { _id: active.id, libelle: "Secteur actif", actif: true }, total: 3, terminees: 2, moyenneMinutes: 60 }, { secteur: { _id: inactive.id, libelle: "Ancien secteur", actif: false }, total: 1, terminees: 0, moyenneMinutes: null }], global: { total: 4, terminees: 2, moyenneMinutes: 60 } }) }));
    await page.getByRole("link", { name: "Accueil", exact: true }).click();
    await page.getByText("Moyenne : 60.0 min", { exact: false }).waitFor();
    await page.getByText("Moyenne : Non disponible", { exact: false }).waitFor();
    await page.getByLabel("Du").fill("2026-01-01");
    await page.getByLabel("Au").fill("2026-12-31");
    await page.getByRole("button", { name: "Filtrer" }).click();
    await page.getByText("Moyenne : 60.0 min", { exact: false }).waitFor();
    await page.unroute("**/api/statistiques/secteurs?*");
    await page.getByRole("link", { name: "Mes sites", exact: true }).click();
    await page.getByRole("heading", { name: "Site principal", exact: true }).waitFor();
    await page.getByRole("button", { name: "Se déconnecter" }).click();
    await page.waitForURL("**/login");
    await page.locator("#email").fill(empty.email);
    await page.locator("#password").fill(password);
    await page.getByRole("button", { name: "Se connecter" }).click();
    await page.waitForURL("**/client");
    await page.getByRole("link", { name: "Mes sites", exact: true }).click();
    await page.getByText("Vous n'avez pas encore de site.").waitFor();
    assert.equal(await page.getByText("Site principal").count(), 0);
    await page.route("**/api/secteurs?*", (route) => route.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
    await page.reload();
    await page.getByText("Aucun secteur actif disponible.").waitFor();
  } finally {
    if (browser) await browser.close();
    if (vite) await vite.close();
    if (api) await new Promise((resolve) => api.close(resolve));
    if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});
