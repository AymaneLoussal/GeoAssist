import { createContext, useContext, useEffect, useState } from "react";
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from "../api/client.js";
import { fetchCurrentUser, loginRequest } from "../services/authService.js";

const AuthContext = createContext(null);

export const getHomePathByRole = (role) => {
  if (role === "client") {
    return "/client";
  }
  if (role === "technicien") {
    return "/technicien";
  }
  return "/login";
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getStoredToken()));

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      setLoading(false);
    };

    window.addEventListener("geoassist:unauthorized", handleUnauthorized);
    return () => {
      window.removeEventListener("geoassist:unauthorized", handleUnauthorized);
    };
  }, []);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }

    let isMounted = true;

    const restoreSession = async () => {
      try {
        const data = await fetchCurrentUser();
        if (isMounted) {
          setUser(data.user);
        }
      } catch (error) {
        if (error.status === 401) {
          clearStoredToken();
        }
        if (isMounted) {
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = async (email, password) => {
    const data = await loginRequest(email, password);
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    clearStoredToken();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return context;
};
