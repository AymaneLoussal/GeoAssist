import { apiRequest } from "../api/client.js";

export const fetchActiveSecteurs = () => apiRequest("/secteurs?actif=true");
