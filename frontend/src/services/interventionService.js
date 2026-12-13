import { apiRequest } from "../api/client.js";

export const reportBreakdown = (data) =>
  apiRequest("/interventions", {
    method: "POST",
    body: JSON.stringify(data),
  });

export const fetchInterventions = (params) =>
  apiRequest(`/interventions?${new URLSearchParams(params)}`);
export const fetchIntervention = (id) => apiRequest(`/interventions/${id}`);
export const fetchNearby = (rayon) =>
  apiRequest(`/interventions/proches?${new URLSearchParams({ rayon })}`);
export const takeIntervention = (id, rayon) =>
  apiRequest(`/interventions/${id}/prise-en-charge`, {
    method: "PATCH",
    body: JSON.stringify({ rayon: Number(rayon) }),
  });
export const updateInterventionStatus = (id, statut) =>
  apiRequest(`/interventions/${id}/statut`, { method: "PATCH", body: JSON.stringify({ statut }) });
export const addInterventionNote = (id, texte) =>
  apiRequest(`/interventions/${id}/notes`, { method: "POST", body: JSON.stringify({ texte }) });
