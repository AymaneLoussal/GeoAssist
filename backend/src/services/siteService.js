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
import { httpError } from "../utils/httpError.js";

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
    throw httpError(400, "Invalid site data");
  }
  const selectedSecteur = await findSecteurById(secteur);
  if (!selectedSecteur) {
    throw httpError(404, "Secteur not found");
  }
  if (!selectedSecteur.actif) {
    throw httpError(400, "Secteur is inactive");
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
    throw httpError(400, "Invalid site update");
  }
  if (
    ("nom" in data && typeof data.nom !== "string") ||
    ("adresse" in data && typeof data.adresse !== "string") ||
    ("secteur" in data &&
      (typeof data.secteur !== "string" || !mongoose.isValidObjectId(data.secteur))) ||
    ("localisation" in data &&
      (data.localisation?.type !== "Point" || !isValidCoordinates(data.localisation?.coordinates)))
  ) {
    throw httpError(400, "Invalid site data");
  }
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      const site = await findSiteByOwner(id, clientId, session);
      if (!site) {
        throw httpError(404, "Site not found");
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
        throw httpError(409, "Site sector and location cannot change after an intervention");
      }
      if (secteurChanged) {
        const secteur = await findSecteurById(data.secteur, session);
        if (!secteur) {
          throw httpError(404, "Secteur not found");
        }
        if (!secteur.actif) {
          throw httpError(400, "Secteur is inactive");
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
