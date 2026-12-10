import { apiRequest } from "../api/client.js";

export const reportBreakdown = (data) => apiRequest("/interventions", {
  method: "POST",
  body: JSON.stringify(data),
});

export const fetchInterventions = (params) => apiRequest(`/interventions?${new URLSearchParams(params)}`);
export const fetchIntervention = (id) => apiRequest(`/interventions/${id}`);
export const fetchNearby = (rayon) => apiRequest(`/interventions/proches?${new URLSearchParams({ rayon })}`);
