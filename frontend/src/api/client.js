const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";

export const apiRequest = async (path, options = {}) => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.message || `Erreur HTTP ${response.status}`);
  }

  return data;
};

export const getHealthStatus = () => apiRequest("/health");
