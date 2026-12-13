import mongoose from "mongoose";
import { isGeoJsonPoint } from "../models/geoPointSchema.js";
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
import { isPlainObject, hasOnlyKeys, isObjectIdString } from "../utils/validation.js";

const SITE_FIELDS = ["nom", "adresse", "secteur", "localisation"];

// Partial update: only the fields that are sent are checked
const isValidSiteChanges = (data) => {
  if ("nom" in data && typeof data.nom !== "string") return false;
  if ("adresse" in data && typeof data.adresse !== "string") return false;
  if ("secteur" in data && !isObjectIdString(data.secteur)) return false;
  if ("localisation" in data && !isGeoJsonPoint(data.localisation)) return false;
  return true;
};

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
  if (
    typeof nom !== "string" ||
    typeof adresse !== "string" ||
    !isObjectIdString(secteur) ||
    !isGeoJsonPoint(localisation)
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
  if (
    !mongoose.isValidObjectId(id) ||
    !isPlainObject(data) ||
    Object.keys(data).length === 0 ||
    !hasOnlyKeys(data, SITE_FIELDS)
  ) {
    throw httpError(400, "Invalid site update");
  }
  if (!isValidSiteChanges(data)) {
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
