import "dotenv/config";
import mongoose from "mongoose";
import User from "./models/User.js";
import Secteur from "./models/Secteur.js";
import Site from "./models/Site.js";
import Intervention from "./models/Intervention.js";
import { users, secteurs, sites, interventions } from "./demoData.js";

const confirmed = process.argv.includes("--confirm");

const userIds = users.map((user) => user._id);
const secteurIds = secteurs.map((secteur) => secteur._id);
const siteIds = sites.map((site) => site._id);
const interventionIds = interventions.map((intervention) => intervention._id);

// Records that are not demo data but point to demo data: deleting the demo data would break them
const findBlockingRecords = async () => {
  const blockingSites = await Site.find({
    _id: { $nin: siteIds },
    $or: [{ client: { $in: userIds } }, { secteur: { $in: secteurIds } }],
  });
  const blockingInterventions = await Intervention.find({
    _id: { $nin: interventionIds },
    $or: [
      { client: { $in: userIds } },
      { technicien: { $in: userIds } },
      { site: { $in: siteIds } },
      { secteur: { $in: secteurIds } },
      { "historiqueStatuts.acteur": { $in: userIds } },
      { "notes.auteur": { $in: userIds } },
    ],
  });
  return [
    ...blockingSites.map((site) => `site ${site._id} (${site.nom})`),
    ...blockingInterventions.map((item) => `intervention ${item._id} (${item.titre})`),
  ];
};

async function resetDemoData() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required");
  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`Database: ${mongoose.connection.name}`);

  const blocking = await findBlockingRecords();
  if (blocking.length > 0) {
    throw new Error(
      `These records use demo data, nothing was deleted:\n  ${blocking.join("\n  ")}`,
    );
  }

  const found = {
    users: await User.find({ _id: { $in: userIds } }),
    secteurs: await Secteur.find({ _id: { $in: secteurIds } }),
    sites: await Site.find({ _id: { $in: siteIds } }),
    interventions: await Intervention.find({ _id: { $in: interventionIds } }),
  };
  console.log(`Demo users: ${found.users.map((user) => user.email).join(", ") || "none"}`);
  console.log(`Demo sectors: ${found.secteurs.map((item) => item.code).join(", ") || "none"}`);
  console.log(`Demo sites: ${found.sites.map((site) => site.nom).join(", ") || "none"}`);
  console.log(
    `Demo interventions: ${found.interventions.map((item) => item.titre).join(", ") || "none"}`,
  );

  if (!confirmed) {
    console.log("Dry run: nothing was deleted. Add --confirm to delete these demo records.");
    return;
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await Intervention.deleteMany({ _id: { $in: interventionIds } }, { session });
      await Site.deleteMany({ _id: { $in: siteIds } }, { session });
      await Secteur.deleteMany({ _id: { $in: secteurIds } }, { session });
      await User.deleteMany({ _id: { $in: userIds } }, { session });
    });
  } finally {
    await session.endSession();
  }
  console.log("Demo records deleted. Run npm run seed to create them again.");
}

try {
  await resetDemoData();
} catch (error) {
  console.error(`Seed reset failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
