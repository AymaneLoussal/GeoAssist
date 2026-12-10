import Intervention from "../models/Intervention.js";

export const findSitesWithInterventions = (siteIds) =>
  Intervention.distinct("site", { site: { $in: siteIds } });

export const interventionExistsForSite = (siteId, session = null) =>
  Intervention.exists({ site: siteId }).session(session);

export const createIntervention = async (data, session) => {
  const [intervention] = await Intervention.create([data], { session });
  return intervention;
};

export const findInterventions = (filter) =>
  Intervention.find(filter).populate("site", "nom adresse localisation").populate("secteur", "libelle actif").sort({ createdAt: -1 }).lean();

export const findIntervention = (filter) =>
  Intervention.findOne(filter).populate("site", "nom adresse localisation").populate("secteur", "libelle actif").populate("historiqueStatuts.acteur", "nom role").populate("notes.auteur", "nom role").lean();
