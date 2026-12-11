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
const jwt = requireBackend("jsonwebtoken");

test("authentication in a real browser", async () => {
  assert.ok(process.env.TEST_MONGODB_URI, "Set TEST_MONGODB_URI to a MongoDB replica set URI");
  const browserPath = process.env.BROWSER_PATH || [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  ].find(existsSync);
  assert.ok(browserPath && existsSync(browserPath), "Set BROWSER_PATH to a Chrome or Edge executable");
  process.env.JWT_SECRET = randomUUID();
  const databaseName = `geoassist_browser_test_${randomUUID().replaceAll("-", "")}`;
  let api;
  let vite;
  let browser;

  try {
    await mongoose.connect(process.env.TEST_MONGODB_URI, { dbName: databaseName });
    const { default: User } = await import("../../backend/src/models/User.js");
    const password = "test-password";
    const passwordHash = await bcrypt.hash(password, 10);
    const client = await User.create({ nom: "Test Client", email: "client@example.test", password: passwordHash, role: "client" });
    await User.create({ nom: "Test Technicien", email: "technicien@example.test", password: passwordHash, role: "technicien" });
    const { default: app } = await import("../../backend/src/app.js");
    api = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => api.once("listening", resolve));
    vite = await createServer({ server: { host: "127.0.0.1", port: 0, proxy: { "/api": { target: `http://127.0.0.1:${api.address().port}`, changeOrigin: true } } } });
    await vite.listen();
    const baseUrl = `http://127.0.0.1:${vite.httpServer.address().port}`;
    browser = await chromium.launch({ executablePath: browserPath, headless: true });
    const page = await browser.newPage();
    const login = async (email, passwordValue) => {
      await page.locator("#email").fill(email);
      await page.locator("#password").fill(passwordValue);
      await page.getByRole("button", { name: "Se connecter" }).click();
    };

    await page.goto(`${baseUrl}/client`);
    await page.waitForURL("**/login");
    await login("client@example.test", "incorrect");
    await page.getByRole("alert").waitFor();
    assert.match(page.url(), /\/login$/);
    await login("client@example.test", password);
    await page.waitForURL("**/client");
    await page.getByText("Espace Client").waitFor();
    await page.reload();
    await page.getByText("Espace Client").waitFor();
    await page.goto(`${baseUrl}/technicien`);
    await page.waitForURL("**/client");
    await page.getByRole("button", { name: "Se déconnecter" }).click();
    await page.waitForURL("**/login");
    assert.equal(await page.evaluate(() => localStorage.getItem("geoassist_token")), null);

    await login("technicien@example.test", password);
    await page.waitForURL("**/technicien");
    await page.getByText("Espace Technicien").waitFor();
    await page.getByText("Aucune position valide.", { exact: false }).waitFor();
    assert.equal(await page.locator(".technician-search-radius").count(), 0);
    await page.evaluate(() => { navigator.geolocation.getCurrentPosition = (success, failure) => failure({ code: 1 }); });
    await page.getByRole("button", { name: "Utiliser ma position GPS" }).click();
    await page.getByText("GPS refusé ou indisponible.", { exact: false }).waitFor();
    await page.evaluate(() => { navigator.geolocation.getCurrentPosition = (success) => success({ coords: { longitude: 2.35, latitude: 48.85 } }); });
    await page.getByRole("button", { name: "Utiliser ma position GPS" }).click();
    await page.getByText("Latitude : 48.85000, longitude : 2.35000").waitFor();
    await page.getByLabel("Rayon en kilomètres").fill("10");
    await page.getByText("Zone de recherche : 10 km").waitFor();
    const radiusAt10Km = await page.locator(".technician-search-radius").evaluate((path) => path.getBBox().width);
    await page.getByLabel("Rayon en kilomètres").fill("25");
    await page.getByText("Zone de recherche : 25 km").waitFor();
    const radiusAt25Km = await page.locator(".technician-search-radius").evaluate((path) => path.getBBox().width);
    assert.ok(radiusAt25Km > radiusAt10Km * 2.4 && radiusAt25Km < radiusAt10Km * 2.6, "25 km radius should be 2.5 times the displayed diameter of 10 km at the same map zoom");
    const markerBox = await page.locator(".technician-position-marker").boundingBox();
    const mapBox = await page.locator(".leaflet-container").boundingBox();
    assert.ok(markerBox.x >= mapBox.x && markerBox.x <= mapBox.x + mapBox.width);
    assert.ok(markerBox.y >= mapBox.y && markerBox.y <= mapBox.y + mapBox.height);
    const circlePathBeforeManualSelection = await page.locator(".technician-search-radius").getAttribute("d");
    const positionTextBeforeManualSelection = await page.locator("#carte-position > p").textContent();
    await page.locator(".leaflet-container").click({ position: { x: 100, y: 100 } });
    await page.waitForFunction((oldPath) => document.querySelector(".technician-search-radius")?.getAttribute("d") !== oldPath, circlePathBeforeManualSelection);
    await page.waitForFunction((oldText) => document.querySelector("#carte-position > p")?.textContent !== oldText, positionTextBeforeManualSelection);
    assert.equal(await page.locator(".technician-position-marker").count(), 1, "manual position selection should keep the technician marker visible");
    await page.getByRole("button", { name: "Enregistrer la position" }).click();
    await page.getByText("Position enregistrée.").waitFor();
    await page.getByRole("checkbox", { name: "Disponible" }).check();
    await page.getByText("Disponibilité enregistrée.").waitFor();
    const technician = await User.findOne({ email: "technicien@example.test" });
    assert.equal(technician.disponible, true);
    assert.equal(technician.localisation.type, "Point");
    assert.ok(technician.positionUpdatedAt);
    await page.getByLabel("Rayon en kilomètres").fill("50");
    await page.getByRole("button", { name: "Rechercher" }).click();
    await page.getByText("Aucune intervention proche.").waitFor();
    const { default: Secteur } = await import("../../backend/src/models/Secteur.js");
    const { default: Site } = await import("../../backend/src/models/Site.js");
    const { default: Intervention } = await import("../../backend/src/models/Intervention.js");
    const secteur = await Secteur.create({ code: "TEST", libelle: "Secteur test", actif: true });
    const site = await Site.create({ nom: "Site test", adresse: "Adresse test", client: client.id, secteur: secteur.id, localisation: technician.localisation });
    await Intervention.create({ titre: "Panne proche", description: "Une panne proche", client: client.id, site: site.id, secteur: secteur.id, localisation: technician.localisation, historiqueStatuts: [{ statut: "a_prendre_en_charge", acteur: client.id }] });
    await page.getByRole("button", { name: "Rechercher" }).click();
    await page.getByText("Panne proche", { exact: false }).waitFor();
    await page.route("**/prise-en-charge", (route) => route.fulfill({ status: 409, contentType: "application/json", body: "{}" }));
    await page.getByRole("button", { name: "Prendre en charge" }).click();
    await page.getByText("Cette intervention n'est plus disponible", { exact: false }).waitFor();
    await page.unroute("**/prise-en-charge");
    await page.getByRole("button", { name: "Prendre en charge" }).click();
    await page.getByText("Intervention prise en charge.").waitFor();
    await page.getByRole("button", { name: "Panne proche", exact: true }).click();
    await page.getByLabel("Observation", { exact: true }).fill("Note du technicien");
    await page.getByRole("button", { name: "Ajouter", exact: true }).click();
    await page.getByText("Note du technicien", { exact: false }).waitFor();
    await page.getByRole("button", { name: "Démarrer" }).click();
    await page.getByRole("button", { name: "Terminer" }).waitFor();
    await page.getByRole("button", { name: "Terminer" }).click();
    await page.getByText("Panne proche — terminee", { exact: false }).waitFor();
    await page.getByLabel("Observation", { exact: true }).waitFor({ state: "hidden" });
    const history = page.getByRole("heading", { name: "Historique" }).locator("..");
    for (const statut of ["a_prendre_en_charge", "affectee", "en_cours", "terminee"]) await history.getByText(statut, { exact: false }).waitFor();
    await page.reload();
    await page.getByText("Espace Technicien").waitFor();
    await page.goto(`${baseUrl}/client`);
    await page.waitForURL("**/technicien");
    await page.getByRole("button", { name: "Se déconnecter" }).click();
    await page.waitForURL("**/login");

    for (const token of ["invalid", jwt.sign({ userId: client.id }, process.env.JWT_SECRET, { expiresIn: -1 })]) {
      await page.evaluate((value) => localStorage.setItem("geoassist_token", value), token);
      await page.goto(`${baseUrl}/client`);
      await page.waitForURL("**/login");
      assert.equal(await page.evaluate(() => localStorage.getItem("geoassist_token")), null);
    }
  } finally {
    if (browser) await browser.close();
    if (vite) await vite.close();
    if (api) await new Promise((resolve) => api.close(resolve));
    if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});
