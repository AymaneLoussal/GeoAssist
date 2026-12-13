import Site from "../models/Site.js";
import "../models/Secteur.js";

export const findSitesByOwner = (clientId) =>
  Site.find({ client: clientId }).populate("secteur").sort({ nom: 1 }).lean();

export const createSite = async (data) => {
  const site = await Site.create(data);
  return site.populate("secteur");
};

export const findSiteByOwner = (id, clientId, session) =>
  Site.findOne({ _id: id, client: clientId }).session(session);

// $inc on __v always writes the site, even when the values are unchanged,
// so a concurrent report creation on the same site conflicts and is retried
export const updateSite = (site, session) =>
  Site.updateOne(
    { _id: site._id },
    {
      $set: {
        nom: site.nom,
        adresse: site.adresse,
        secteur: site.secteur,
        localisation: site.localisation,
      },
      $inc: { __v: 1 },
    },
    { session },
  );

export const findSiteWithSecteur = (id, session) =>
  Site.findById(id).populate("secteur").session(session).lean();

// Writes the site inside the transaction so a report creation and a site edit
// on the same site conflict and MongoDB retries one of them
export const lockSiteForIntervention = (siteId, clientId, session) =>
  Site.findOneAndUpdate(
    { _id: siteId, client: clientId },
    { $inc: { __v: 1 } },
    { session, returnDocument: "after" },
  );
