import Site from "../models/Site.js";
import Secteur from "../models/Secteur.js";
import mongoose from "mongoose";
import Intervention from "../models/Intervention.js";
import { isValidCoordinates } from "../models/geoPointSchema.js";

export const findSitesByClient = async (clientId) => {
  const sites = await Site.find({ client: clientId }).populate("secteur").sort({ nom: 1 }).lean();
  const siteIds = await Intervention.distinct("site", { site: { $in: sites.map((site) => site._id) } });
  return sites.map((site) => ({ ...site, hasInterventions: siteIds.some((id) => id.equals(site._id)) }));
};

export const createClientSite = async (data, clientId) => {
  const { nom, adresse, secteur, localisation } = data || {};
  const coordinates = localisation?.coordinates;
  if (typeof nom !== "string" || typeof adresse !== "string" ||
      typeof secteur !== "string" || !mongoose.isValidObjectId(secteur) ||
      localisation?.type !== "Point" || !Array.isArray(coordinates) || coordinates.length !== 2 ||
      !coordinates.every((value) => typeof value === "number" && Number.isFinite(value)) ||
      coordinates[0] < -180 || coordinates[0] > 180 || coordinates[1] < -90 || coordinates[1] > 90) {
    const error = new Error("Invalid site data");
    error.statusCode = 400;
    throw error;
  }
  const selectedSecteur = await Secteur.findById(secteur);
  if (!selectedSecteur) {
    const error = new Error("Secteur not found");
    error.statusCode = 404;
    throw error;
  }
  if (!selectedSecteur.actif) {
    const error = new Error("Secteur is inactive");
    error.statusCode = 400;
    throw error;
  }
  const site = await Site.create({ nom, adresse, secteur, localisation, client: clientId });
  return site.populate("secteur");
};

export const updateClientSite = async (id, data, clientId) => {
  const allowed = ["nom", "adresse", "secteur", "localisation"];
  if (!mongoose.isValidObjectId(id) || !data || typeof data !== "object" || Array.isArray(data) ||
      !Object.keys(data).length || Object.keys(data).some((key) => !allowed.includes(key))) {
    const error = new Error("Invalid site update"); error.statusCode = 400; throw error;
  }
  if (("nom" in data && typeof data.nom !== "string") || ("adresse" in data && typeof data.adresse !== "string") ||
      ("secteur" in data && (typeof data.secteur !== "string" || !mongoose.isValidObjectId(data.secteur))) ||
      ("localisation" in data && (data.localisation?.type !== "Point" || !isValidCoordinates(data.localisation?.coordinates)))) {
    const error = new Error("Invalid site data"); error.statusCode = 400; throw error;
  }
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      const site = await Site.findOne({ _id: id, client: clientId }).session(session);
      if (!site) { const error = new Error("Site not found"); error.statusCode = 404; throw error; }
      const secteurChanged = "secteur" in data && !site.secteur.equals(data.secteur);
      const locationChanged = "localisation" in data &&
        (site.localisation.type !== data.localisation.type || site.localisation.coordinates.some((value, index) => value !== data.localisation.coordinates[index]));
      if ((secteurChanged || locationChanged) && await Intervention.exists({ site: site._id }).session(session)) {
        const error = new Error("Site sector and location cannot change after an intervention"); error.statusCode = 409; throw error;
      }
      if (secteurChanged) {
        const secteur = await Secteur.findById(data.secteur).session(session);
        if (!secteur) { const error = new Error("Secteur not found"); error.statusCode = 404; throw error; }
        if (!secteur.actif) { const error = new Error("Secteur is inactive"); error.statusCode = 400; throw error; }
      }
      site.set(data);
      await site.validate();
      // Every update writes the site, even when submitted values are unchanged.
      await Site.updateOne({ _id: site._id }, { $set: { nom: site.nom, adresse: site.adresse, secteur: site.secteur, localisation: site.localisation }, $inc: { __v: 1 } }, { session });
      result = await Site.findById(site._id).populate("secteur").session(session).lean();
      result.hasInterventions = Boolean(await Intervention.exists({ site: site._id }).session(session));
    });
    return result;
  } finally { await session.endSession(); }
};
