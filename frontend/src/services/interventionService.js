import { apiRequest } from "../api/client.js";

export const reportBreakdown = (data) => apiRequest("/interventions", {
  method: "POST",
  body: JSON.stringify(data),
});
