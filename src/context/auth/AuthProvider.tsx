// src/context/AuthContext.tsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "./AuthContext";
import { TOKEN_KEY } from "../../api/utils/token";
import { clearRefreshState, refreshAccessToken } from "../../api/utils/createApi";
import { LogoTangy } from "../../components/LogoTangy/LogoTangy";

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const navigate = useNavigate();
  const [token, setToken] = useState(
    () => sessionStorage.getItem(TOKEN_KEY) ?? "",
  );
  const [isAuthLoading, setIsAuthLoading] = useState(
    () => !!sessionStorage.getItem(TOKEN_KEY),
  );

  useEffect(() => {
    let active = true;

    if (!sessionStorage.getItem(TOKEN_KEY)) {
      return () => {
        active = false;
      };
    }

    void refreshAccessToken()
      .then((newToken) => {
        if (active) setToken(newToken);
      })
      .catch(() => {
        sessionStorage.removeItem(TOKEN_KEY);
        clearRefreshState();
        if (active) setToken("");
      })
      .finally(() => {
        if (active) setIsAuthLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const redirectToLogin = () => {
      void navigate("/login", { replace: true });
    };

    globalThis.addEventListener("auth:redirect-login", redirectToLogin);
    return () => {
      globalThis.removeEventListener("auth:redirect-login", redirectToLogin);
    };
  }, [navigate]);

  const setAuthToken = (newToken: string) => {
    sessionStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
  };

  const clearAuthToken = () => {
    sessionStorage.removeItem(TOKEN_KEY);
    clearRefreshState();
    setToken("");
  };

  const value = useMemo(
    () => ({
      token,
      isAuthenticated: !!token,
      isAuthLoading,
      setAuthToken,
      clearAuthToken,
    }),
    [token, isAuthLoading],
  );

  return (
    <AuthContext.Provider value={value}>
      {isAuthLoading ? (
        <div
          role="status"
          aria-live="polite"
          style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 20,
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 20,
              transform: "scale(2)",
            }}
          >
            <LogoTangy type />
          </div>
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
};
