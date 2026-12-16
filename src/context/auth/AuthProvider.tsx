import { useEffect, useMemo, useState } from "react";
import { AuthContext } from "./AuthContext";
import { TOKEN_KEY } from "../../api/utils/token";
import { clearRefreshState, refreshAccessToken } from "../../api/utils/createApi";
import { LogoTangy } from "../../components/LogoTangy/LogoTangy";

type AuthStatus = "initializing" | "authenticated" | "unauthenticated";

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) ?? "");
  const [status, setStatus] = useState<AuthStatus>("initializing");

  useEffect(() => {
    let active = true;

    void refreshAccessToken()
      .then((newToken) => {
        if (!active) return;
        setToken(newToken);
        setStatus("authenticated");
      })
      .catch(() => {
        sessionStorage.removeItem(TOKEN_KEY);
        clearRefreshState();
        if (!active) return;
        setToken("");
        setStatus("unauthenticated");
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const markUnauthenticated = () => {
      setToken("");
      setStatus("unauthenticated");
    };

    globalThis.addEventListener("auth:unauthenticated", markUnauthenticated);
    return () => {
      globalThis.removeEventListener("auth:unauthenticated", markUnauthenticated);
    };
  }, []);

  const setAuthToken = (newToken: string) => {
    sessionStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    setStatus("authenticated");
  };

  const clearAuthToken = () => {
    sessionStorage.removeItem(TOKEN_KEY);
    clearRefreshState();
    setToken("");
    setStatus("unauthenticated");
  };

  const value = useMemo(
    () => ({
      token,
      status,
      isAuthenticated: status === "authenticated",
      isAuthLoading: status === "initializing",
      setAuthToken,
      clearAuthToken,
    }),
    [token, status],
  );

  return (
    <AuthContext.Provider value={value}>
      {status === "initializing" ? (
        <div
          role="status"
          aria-live="polite"
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div style={{ transform: "scale(2)" }}>
            <LogoTangy type />
          </div>
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
};
