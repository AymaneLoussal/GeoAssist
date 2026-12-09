import { apiRequest } from "../api/client.js";

export const fetchSites = () => apiRequest("/sites");
