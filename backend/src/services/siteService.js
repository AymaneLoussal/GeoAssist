import mongoose from "mongoose";
import { isValidCoordinates } from "../models/geoPointSchema.js";
import {
  findSitesByOwner,
  createSite,
  findSiteByOwner,
  updateSite,
  findSiteWithSecteur,
} from "../repositories/siteRepository.js";
import { findSecteurById } from "../repositories/secteurRepository.js";
import {
  findSitesWithInterventions,
  interventionExistsForSite,
} from "../repositories/interventionRepository.js";

export const findSitesByClient = async (clientId) => {
  const sites = await findSitesByOwner(clientId);
  const siteIds = await findSitesWithInterventions(sites.map((site) => site._id));
  return sites.map((site) => ({
    ...site,
    hasInterventions: siteIds.some((id) => id.equals(site._id)),
  }));
};

export const createClientSite = async (data, clientId) => {
  const { nom, adresse, secteur, localisation } = data || {};
  const coordinates = localisation?.coordinates;
  if (
    typeof nom !== "string" ||
    typeof adresse !== "string" ||
    typeof secteur !== "string" ||
    !mongoose.isValidObjectId(secteur) ||
    localisation?.type !== "Point" ||
    !Array.isArray(coordinates) ||
    coordinates.length !== 2 ||
    !coordinates.every((value) => typeof value === "number" && Number.isFinite(value)) ||
    coordinates[0] < -180 ||
    coordinates[0] > 180 ||
    coordinates[1] < -90 ||
    coordinates[1] > 90
  ) {
    const error = new Error("Invalid site data");
    error.statusCode = 400;
    throw error;
  }
  const selectedSecteur = await findSecteurById(secteur);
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
  return createSite({ nom, adresse, secteur, localisation, client: clientId });
};

export const updateClientSite = async (id, data, clientId) => {
  const allowed = ["nom", "adresse", "secteur", "localisation"];
  if (
    !mongoose.isValidObjectId(id) ||
    !data ||
    typeof data !== "object" ||
    Array.isArray(data) ||
    !Object.keys(data).length ||
    Object.keys(data).some((key) => !allowed.includes(key))
  ) {
    const error = new Error("Invalid site update");
    error.statusCode = 400;
    throw error;
  }
  if (
    ("nom" in data && typeof data.nom !== "string") ||
    ("adresse" in data && typeof data.adresse !== "string") ||
    ("secteur" in data &&
      (typeof data.secteur !== "string" || !mongoose.isValidObjectId(data.secteur))) ||
    ("localisation" in data &&
      (data.localisation?.type !== "Point" || !isValidCoordinates(data.localisation?.coordinates)))
  ) {
    const error = new Error("Invalid site data");
    error.statusCode = 400;
    throw error;
  }
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      const site = await findSiteByOwner(id, clientId, session);
      if (!site) {
        const error = new Error("Site not found");
        error.statusCode = 404;
        throw error;
      }
      const secteurChanged = "secteur" in data && !site.secteur.equals(data.secteur);
      const locationChanged =
        "localisation" in data &&
        (site.localisation.type !== data.localisation.type ||
          site.localisation.coordinates.some(
            (value, index) => value !== data.localisation.coordinates[index],
          ));
      if (
        (secteurChanged || locationChanged) &&
        (await interventionExistsForSite(site._id, session))
      ) {
        const error = new Error("Site sector and location cannot change after an intervention");
        error.statusCode = 409;
        throw error;
      }
      if (secteurChanged) {
        const secteur = await findSecteurById(data.secteur, session);
        if (!secteur) {
          const error = new Error("Secteur not found");
          error.statusCode = 404;
          throw error;
        }
        if (!secteur.actif) {
          const error = new Error("Secteur is inactive");
          error.statusCode = 400;
          throw error;
        }
      }
      site.set(data);
      await site.validate();
      // Every update writes the site, even when submitted values are unchanged.
      await updateSite(site, session);
      result = await findSiteWithSecteur(site._id, session);
      result.hasInterventions = Boolean(await interventionExistsForSite(site._id, session));
    });
    return result;
  } finally {
    await session.endSession();
  }
};
