import { createContext } from "react";

interface AuthContextProps {
  token: string;
  status: "initializing" | "authenticated" | "unauthenticated";
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  setAuthToken: (token: string) => void;
  clearAuthToken: () => void;
}

export const AuthContext = createContext<AuthContextProps | null>(null);
