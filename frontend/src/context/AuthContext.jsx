import React, { createContext, useContext, useState, useEffect } from "react";
import api from "../services/api";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem("stagnisafe_token"));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      if (token) {
        try {
          const profile = await api.getMe();
          setUser(profile);
        } catch (err) {
          console.warn("Session expired or invalid token:", err);
          logout();
        }
      }
      setLoading(false);
    }
    loadUser();
  }, [token]);

  const login = async (credentials) => {
    const res = await api.login(credentials);
    localStorage.setItem("stagnisafe_token", res.access_token);
    setToken(res.access_token);
    setUser(res.user);
    return res.user;
  };

  const register = async (userData) => {
    const res = await api.register(userData);
    localStorage.setItem("stagnisafe_token", res.access_token);
    setToken(res.access_token);
    setUser(res.user);
    return res.user;
  };

  const logout = () => {
    localStorage.removeItem("stagnisafe_token");
    setToken(null);
    setUser(null);
  };

  // Quick switch for demo testing
  const switchRole = async (email, password = "Password123!") => {
    return login({ email_or_phone: email, password });
  };

  const isStaff = user && user.role !== "citizen";
  const isWardOfficer = user && user.role === "ward_officer";
  const isMunicipalAdmin = user && (user.role === "municipal_admin" || user.role === "municipal_staff");
  const isDistrictCollector = user && user.role === "district_collector";

  return (
    <AuthContext.Provider value={{
      user,
      token,
      loading,
      login,
      register,
      logout,
      switchRole,
      isStaff,
      isWardOfficer,
      isMunicipalAdmin,
      isDistrictCollector
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
