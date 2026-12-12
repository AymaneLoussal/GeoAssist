import { isValidCoordinates } from "../models/geoPointSchema.js";
import { updateTechnician } from "../repositories/userRepository.js";
import { httpError } from "../utils/httpError.js";

export const setPosition = async (id, data) => {
  if (
    !data ||
    Object.keys(data).length !== 1 ||
    !data.localisation ||
    Object.keys(data.localisation).some((key) => !["type", "coordinates"].includes(key)) ||
    data.localisation.type !== "Point" ||
    !isValidCoordinates(data.localisation.coordinates)
  ) {
    throw httpError(400, "Invalid position");
  }
  return updateTechnician(id, { localisation: data.localisation, positionUpdatedAt: new Date() });
};

export const setAvailability = async (id, data) => {
  if (!data || Object.keys(data).length !== 1 || typeof data.disponible !== "boolean") {
    throw httpError(400, "Invalid availability");
  }
  return updateTechnician(id, { disponible: data.disponible });
};
