import { isValidCoordinates } from "../models/geoPointSchema.js";
import { updateTechnician } from "../repositories/userRepository.js";

export const setPosition = async (id, data) => {
  if (
    !data ||
    Object.keys(data).length !== 1 ||
    !data.localisation ||
    Object.keys(data.localisation).some((key) => !["type", "coordinates"].includes(key)) ||
    data.localisation.type !== "Point" ||
    !isValidCoordinates(data.localisation.coordinates)
  ) {
    const error = new Error("Invalid position");
    error.statusCode = 400;
    throw error;
  }
  return updateTechnician(id, { localisation: data.localisation, positionUpdatedAt: new Date() });
};

export const setAvailability = async (id, data) => {
  if (!data || Object.keys(data).length !== 1 || typeof data.disponible !== "boolean") {
    const error = new Error("Invalid availability");
    error.statusCode = 400;
    throw error;
  }
  return updateTechnician(id, { disponible: data.disponible });
};
