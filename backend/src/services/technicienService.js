import { isGeoJsonPoint } from "../models/geoPointSchema.js";
import { updateTechnician } from "../repositories/userRepository.js";
import { httpError } from "../utils/httpError.js";
import { isPlainObject, hasOnlyKeys } from "../utils/validation.js";

export const setPosition = async (id, data) => {
  if (!isPlainObject(data) || !hasOnlyKeys(data, ["localisation"])) {
    throw httpError(400, "Invalid position");
  }
  const { localisation } = data;
  if (
    !isPlainObject(localisation) ||
    !hasOnlyKeys(localisation, ["type", "coordinates"]) ||
    !isGeoJsonPoint(localisation)
  ) {
    throw httpError(400, "Invalid position");
  }
  return updateTechnician(id, { localisation, positionUpdatedAt: new Date() });
};

export const setAvailability = async (id, data) => {
  if (
    !isPlainObject(data) ||
    !hasOnlyKeys(data, ["disponible"]) ||
    typeof data.disponible !== "boolean"
  ) {
    throw httpError(400, "Invalid availability");
  }
  return updateTechnician(id, { disponible: data.disponible });
};
