import { jwtDecode } from "jwt-decode";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./useAuth";

type ProtectedRouteProps = {
  requiredRole?: "admin";
};

type AccessTokenPayload = {
  role?: string;
};

const AuthenticatedRoute = ({ requiredRole }: ProtectedRouteProps) => {
  const { token, status } = useAuth();
  const location = useLocation();

  if (status === "initializing") return null;

  if (status === "unauthenticated") {
    const returnTo = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to="/login" replace state={{ returnTo }} />;
  }

  if (requiredRole === "admin") {
    let role: string;
    try {
      role = jwtDecode<AccessTokenPayload>(token).role ?? "";
    } catch {
      return <Navigate to="/" replace />;
    }

    if (role !== "admin") return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export const ProtectedRoute = () => <AuthenticatedRoute />;

export const AdminRoute = () => <AuthenticatedRoute requiredRole="admin" />;
