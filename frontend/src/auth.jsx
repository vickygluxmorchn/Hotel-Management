import { createContext, useContext, useState } from "react";
import { api } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("lux_user") || "null"));

  const saveSession = (data) => {
    localStorage.setItem("lux_access", data.access);
    localStorage.setItem("lux_refresh", data.refresh);
    localStorage.setItem("lux_user", JSON.stringify(data.user));
    setUser(data.user);
  };

  const login = async (username, password) => {
    const { data } = await api.post("/auth/login/", { username, password });
    saveSession(data);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post("/auth/register/", payload);
    saveSession(data);
    return data.user;
  };

  const logout = () => {
    localStorage.clear();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
