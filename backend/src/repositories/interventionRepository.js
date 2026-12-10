import Intervention from "../models/Intervention.js";

export const findSitesWithInterventions = (siteIds) =>
  Intervention.distinct("site", { site: { $in: siteIds } });

export const interventionExistsForSite = (siteId, session = null) =>
  Intervention.exists({ site: siteId }).session(session);

export const createIntervention = async (data, session) => {
  const [intervention] = await Intervention.create([data], { session });
  return intervention;
};
