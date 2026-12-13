import { apiRequest } from "../api/client.js";

export const fetchSectorStatistics = (filters) =>
  apiRequest(`/statistiques/secteurs?${new URLSearchParams(filters)}`);
