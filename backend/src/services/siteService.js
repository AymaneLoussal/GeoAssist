import Site from "../models/Site.js";
import Secteur from "../models/Secteur.js";
import mongoose from "mongoose";

export const findSitesByClient = (clientId) =>
  Site.find({ client: clientId }).populate("secteur").sort({ nom: 1 });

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
