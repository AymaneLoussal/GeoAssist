import { findSitesByClient, createClientSite } from "../services/siteService.js";

export const getSites = async (req, res) => {
  const sites = await findSitesByClient(req.user._id);
  res.status(200).json(sites);
};

export const createSite = async (req, res) => {
  const site = await createClientSite(req.body, req.user._id);
  res.status(201).json(site);
};
