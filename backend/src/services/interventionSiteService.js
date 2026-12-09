import Site from "../models/Site.js";

export const lockSiteForIntervention = async (siteId, clientId, session) => {
  return Site.findOneAndUpdate(
    { _id: siteId, client: clientId },
    { $inc: { __v: 1 } },
    { session, returnDocument: "after" }
  );
};
