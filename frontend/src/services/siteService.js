import { apiRequest } from "../api/client.js";

export const fetchSites = () => apiRequest("/sites");

export const createSite = (site) =>
  apiRequest("/sites", {
    method: "POST",
    body: JSON.stringify(site),
  });

export const updateSite = (id, site) =>
  apiRequest(`/sites/${id}`, {
    method: "PATCH",
    body: JSON.stringify(site),
  });
