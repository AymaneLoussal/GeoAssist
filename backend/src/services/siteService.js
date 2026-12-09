import Site from "../models/Site.js";
import "../models/Secteur.js";

export const findSitesByClient = (clientId) =>
  Site.find({ client: clientId }).populate("secteur").sort({ nom: 1 });
