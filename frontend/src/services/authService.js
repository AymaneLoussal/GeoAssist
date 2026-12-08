import { apiRequest } from "../api/client.js";

export const loginRequest = (email, password) =>
  apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

export const fetchCurrentUser = () => apiRequest("/auth/me");
