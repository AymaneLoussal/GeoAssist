import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "./models/User.js";
import Secteur from "./models/Secteur.js";
import Site from "./models/Site.js";
import Intervention from "./models/Intervention.js";
import { lockSiteForIntervention } from "./repositories/siteRepository.js";
import { findSecteurById } from "./repositories/secteurRepository.js";
import {
  createIntervention,
  technicianHasActiveMission,
} from "./repositories/interventionRepository.js";
import { lockTechnician } from "./repositories/userRepository.js";
import { users, secteurs, sites, interventions } from "./demoData.js";

const CONFLICT_HELP =
  "Existing records were not modified. Run npm run seed:reset to replace old demo data.";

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
      throw new Error(`Demo user conflict: ${user.email}. ${CONFLICT_HELP}`);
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
      throw new Error(`Demo sector conflict: ${secteur.code}. ${CONFLICT_HELP}`);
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
      throw new Error(`Demo site conflict: ${site._id}. ${CONFLICT_HELP}`);
    }
  }

  for (const item of interventions) {
    const existing = await Intervention.findById(item._id);
    if (
      existing &&
      (!existing.site.equals(sites[item.site]._id) ||
        !existing.client.equals(sites[item.site].client) ||
        existing.titre !== item.titre)
    ) {
      throw new Error(`Demo intervention conflict: ${item._id}. ${CONFLICT_HELP}`);
    }
  }

  const counts = { users: 0, secteurs: 0, sites: 0, interventions: 0 };
  for (const { coordinates, ...user } of users) {
    if (!(await User.exists({ _id: user._id }))) {
      await User.create({
        ...user,
        password: await bcrypt.hash(user.password, 10),
        ...(coordinates && {
          localisation: { type: "Point", coordinates },
          positionUpdatedAt: new Date(Date.UTC(2026, 0, 1, 8)),
        }),
      });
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
  for (let index = 0; index < interventions.length; index++) {
    const item = interventions[index];
    const id = item._id;
    if (await Intervention.exists({ _id: id })) continue;
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const site = await lockSiteForIntervention(
          sites[item.site]._id,
          sites[item.site].client,
          session,
        );
        if (!site) throw new Error("Demo site missing");
        // Only the historical Sud interventions may use the inactive sector
        const secteur = await findSecteurById(site.secteur, session);
        if (!secteur?.actif && !item.beforeSectorDeactivation)
          throw new Error("Demo site sector is inactive");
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
            titre: item.titre,
            description: item.description,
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
