import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "./models/User.js";
import Secteur from "./models/Secteur.js";
import Site from "./models/Site.js";
import Intervention from "./models/Intervention.js";
import { lockSiteForIntervention } from "./services/interventionSiteService.js";
import { findSecteurById } from "./repositories/secteurRepository.js";
import {
  createIntervention,
  technicianHasActiveMission,
} from "./repositories/interventionRepository.js";
import { lockTechnician } from "./repositories/userRepository.js";

const users = [
  {
    _id: "627000000000000000000001",
    nom: "Client Démo 1",
    email: "client1@geoassist.test",
    role: "client",
    password: "Client123!",
  },
  {
    _id: "627000000000000000000002",
    nom: "Client Démo 2",
    email: "client2@geoassist.test",
    role: "client",
    password: "Client123!",
  },
  {
    _id: "627000000000000000000003",
    nom: "Technicien Démo 1",
    email: "tech1@geoassist.test",
    role: "technicien",
    password: "Tech123!",
  },
  {
    _id: "627000000000000000000004",
    nom: "Technicien Démo 2",
    email: "tech2@geoassist.test",
    role: "technicien",
    password: "Tech123!",
  },
];

const secteurs = [
  {
    _id: "627000000000000000000011",
    code: "DEMO-SAFI-CENTRE",
    libelle: "Safi Centre",
    actif: true,
  },
  { _id: "627000000000000000000012", code: "DEMO-SAFI-NORD", libelle: "Safi Nord", actif: true },
  { _id: "627000000000000000000013", code: "DEMO-SAFI-SUD", libelle: "Safi Sud", actif: false },
];

const sites = [
  {
    _id: "627000000000000000000021",
    nom: "Démo - Centre 1",
    adresse: "Avenue Mohammed V, Safi",
    client: users[0]._id,
    secteur: secteurs[0]._id,
    coordinates: [-9.2372, 32.2994],
  },
  {
    _id: "627000000000000000000022",
    nom: "Démo - Nord 1",
    adresse: "Route de Marrakech, Safi",
    client: users[0]._id,
    secteur: secteurs[1]._id,
    coordinates: [-9.229, 32.312],
  },
  {
    _id: "627000000000000000000023",
    nom: "Démo - Sud 1",
    adresse: "Route de Souiria, Safi",
    client: users[0]._id,
    secteur: secteurs[2]._id,
    coordinates: [-9.2275, 32.282],
  },
  {
    _id: "627000000000000000000024",
    nom: "Démo - Centre 2",
    adresse: "Boulevard Zerktouni, Safi",
    client: users[1]._id,
    secteur: secteurs[0]._id,
    coordinates: [-9.2385, 32.2965],
  },
  {
    _id: "627000000000000000000025",
    nom: "Démo - Nord 2",
    adresse: "Quartier Sidi Bouzid, Safi",
    client: users[1]._id,
    secteur: secteurs[1]._id,
    coordinates: [-9.24, 32.322],
  },
  {
    _id: "627000000000000000000026",
    nom: "Démo - Sud 2",
    adresse: "Quartier Plateau, Safi",
    client: users[1]._id,
    secteur: secteurs[2]._id,
    coordinates: [-9.2175, 32.287],
  },
];

const interventionData = [
  { site: 0, statut: "a_prendre_en_charge" },
  { site: 1, statut: "a_prendre_en_charge" },
  { site: 3, statut: "a_prendre_en_charge" },
  { site: 4, statut: "a_prendre_en_charge" },
  { site: 0, statut: "affectee", technicien: 2 },
  { site: 3, statut: "en_cours", technicien: 3 },
  { site: 0, statut: "terminee", technicien: 2, minutes: 30 },
  { site: 0, statut: "terminee", technicien: 3, minutes: 90 },
  { site: 3, statut: "terminee", technicien: 2, minutes: 45 },
  { site: 4, statut: "terminee", technicien: 3, minutes: 75 },
];

async function seed() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required");
  await mongoose.connect(process.env.MONGODB_URI, { autoIndex: false });

  for (const user of users) {
    const existing = await User.findOne({ $or: [{ _id: user._id }, { email: user.email }] }).select(
      "+password",
    );
    if (
      existing &&
      (existing.id !== user._id ||
        existing.email !== user.email ||
        existing.role !== user.role ||
        !(await bcrypt.compare(user.password, existing.password)))
    ) {
      throw new Error(`Demo user conflict: ${user.email}. Existing records were not modified.`);
    }
  }
  for (const secteur of secteurs) {
    const existing = await Secteur.findOne({ $or: [{ _id: secteur._id }, { code: secteur.code }] });
    if (
      existing &&
      (existing.id !== secteur._id ||
        existing.code !== secteur.code ||
        existing.actif !== secteur.actif)
    ) {
      throw new Error(`Demo sector conflict: ${secteur.code}. Existing records were not modified.`);
    }
  }
  for (const site of sites) {
    const existing = await Site.findById(site._id);
    if (
      existing &&
      (!existing.client.equals(site.client) ||
        existing.nom !== site.nom ||
        !existing.secteur.equals(site.secteur) ||
        existing.localisation.coordinates.some((value, index) => value !== site.coordinates[index]))
    ) {
      throw new Error(`Demo site conflict: ${site._id}. Existing records were not modified.`);
    }
  }

  const counts = { users: 0, secteurs: 0, sites: 0, interventions: 0 };
  for (const user of users) {
    if (!(await User.exists({ _id: user._id }))) {
      await User.create({ ...user, password: await bcrypt.hash(user.password, 10) });
      counts.users++;
    }
  }
  for (const secteur of secteurs) {
    if (!(await Secteur.exists({ _id: secteur._id }))) {
      await Secteur.create(secteur);
      counts.secteurs++;
    }
  }
  for (const { coordinates, ...site } of sites) {
    if (!(await Site.exists({ _id: site._id }))) {
      await Site.create({ ...site, localisation: { type: "Point", coordinates } });
      counts.sites++;
    }
  }
  await Intervention.init();
  for (let index = 0; index < interventionData.length; index++) {
    const item = interventionData[index];
    const id = `6270000000000000000000${String(31 + index).padStart(2, "0")}`;
    const existing = await Intervention.findById(id);
    if (existing) {
      if (
        !existing.site.equals(sites[item.site]._id) ||
        !existing.client.equals(sites[item.site].client)
      )
        throw new Error(`Demo intervention conflict: ${id}`);
      continue;
    }
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const site = await lockSiteForIntervention(
          sites[item.site]._id,
          sites[item.site].client,
          session,
        );
        if (!site || !(await findSecteurById(site.secteur, session))?.actif)
          throw new Error("Demo site missing or inactive");
        const createdAt = new Date(Date.UTC(2026, 0, 1, 9 + index));
        const history = [{ statut: "a_prendre_en_charge", acteur: site.client, date: createdAt }];
        const technician = item.technicien === undefined ? null : users[item.technicien]._id;
        if (technician && ["affectee", "en_cours"].includes(item.statut)) {
          await lockTechnician(technician, session);
          if (await technicianHasActiveMission(technician, session))
            throw new Error("Demo technician already has an active mission");
        }
        if (technician)
          history.push({
            statut: "affectee",
            acteur: technician,
            date: new Date(createdAt.getTime() + 5 * 60000),
          });
        if (["en_cours", "terminee"].includes(item.statut))
          history.push({
            statut: "en_cours",
            acteur: technician,
            date: new Date(createdAt.getTime() + 10 * 60000),
          });
        const closedAt = item.minutes ? new Date(createdAt.getTime() + item.minutes * 60000) : null;
        if (closedAt) history.push({ statut: "terminee", acteur: technician, date: closedAt });
        await createIntervention(
          {
            _id: id,
            titre: `Panne démo ${index + 1}`,
            description: "Intervention de démonstration",
            client: site.client,
            site: site._id,
            secteur: site.secteur,
            localisation: site.localisation,
            statut: item.statut,
            technicien: technician,
            historiqueStatuts: history,
            createdAt,
            updatedAt: closedAt || history[history.length - 1].date,
            closedAt,
          },
          session,
        );
        counts.interventions++;
      });
    } finally {
      await session.endSession();
    }
  }
  console.log(
    `Created ${counts.users} users, ${counts.secteurs} sectors, ${counts.sites} sites and ${counts.interventions} interventions.`,
  );
}

try {
  await seed();
} catch (error) {
  console.error(`Seed failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
