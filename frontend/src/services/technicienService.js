import { apiRequest } from "../api/client.js";

export const updatePosition = (coordinates) =>
  apiRequest("/techniciens/me/position", {
    method: "PATCH",
    body: JSON.stringify({ localisation: { type: "Point", coordinates } }),
  });
export const updateAvailability = (disponible) =>
  apiRequest("/techniciens/me/disponibilite", {
    method: "PATCH",
    body: JSON.stringify({ disponible }),
  });
