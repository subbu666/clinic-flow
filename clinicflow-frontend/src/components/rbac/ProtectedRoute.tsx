import { Navigate } from "@tanstack/react-router";
import { useAuth, type Role } from "@/context/AuthContext";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  return <>{children}</>;
}

export function RoleBasedRoute({ allow, children }: { allow: Role[]; children: React.ReactNode }) {
  const { user, role } = useAuth();
  if (!user) return <Navigate to="/login" />;
  if (!role || !allow.includes(role)) return <Navigate to="/dashboard" />;
  return <>{children}</>;
}
