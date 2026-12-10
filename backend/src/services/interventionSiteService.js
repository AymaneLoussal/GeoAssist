import { writeSiteForIntervention } from "../repositories/siteRepository.js";

export const lockSiteForIntervention = async (siteId, clientId, session) => {
  return writeSiteForIntervention(siteId, clientId, session);
};
