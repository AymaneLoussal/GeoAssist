import { findSitesByClient } from "../services/siteService.js";

export const getSites = async (req, res) => {
  const sites = await findSitesByClient(req.user._id);
  res.status(200).json(sites);
};
