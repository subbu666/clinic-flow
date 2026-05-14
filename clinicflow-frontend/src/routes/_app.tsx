import { createFileRoute, Navigate } from "@tanstack/react-router";
import { MainLayout } from "@/layouts/MainLayout";
import { useAuth } from "@/context/AuthContext";

export const Route = createFileRoute("/_app")({
  component: AppShell,
});

function AppShell() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  return <MainLayout />;
}
