import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useAuth } from "@/context/AuthContext";
import {
  Activity, Calendar, Stethoscope, Users, FileText, Receipt, Settings,
  LogOut, Building2, ChevronDown, Menu, X
} from "lucide-react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

interface NavItem { label: string; to: string; icon: React.ElementType; }

export function MainLayout() {
  const { user, role, logout, clinics, activeClinicId, setActiveClinic } = useAuth();
  const nav = useNavigate();
  const router = useRouterState();
  const path = router.location.pathname;
  const [open, setOpen] = useState(false);
  const [clinicOpen, setClinicOpen] = useState(false);

  const items: NavItem[] = role === "DOCTOR"
    ? [
        { label: "Dashboard", to: "/dashboard", icon: Activity },
        { label: "Appointments", to: "/doctors", icon: Calendar },
        { label: "Patients (EMR)", to: "/emr", icon: Users },
        { label: "Prescriptions", to: "/patients", icon: FileText },
        { label: "Billing", to: "/billing", icon: Receipt },
        { label: "Settings", to: "/settings", icon: Settings },
      ]
    : [
        { label: "Dashboard", to: "/dashboard", icon: Activity },
        { label: "Book Appointment", to: "/book-appointment", icon: Calendar },
        { label: "Doctors", to: "/doctors", icon: Stethoscope },
        { label: "Prescriptions", to: "/patients", icon: FileText },
        { label: "Billing", to: "/billing", icon: Receipt },
        { label: "Settings", to: "/settings", icon: Settings },
      ];

  const activeClinic = clinics.find((c) => c.id === activeClinicId) ?? clinics[0];

  const onLogout = () => {
    logout();
    toast.success("Logged out");
    nav({ to: "/login" });
  };

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 shrink-0 border-r border-border/60 bg-sidebar/80 backdrop-blur-xl transition-transform ${open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
        <div className="flex h-16 items-center justify-between px-5 border-b border-border/60">
          <Link to="/dashboard" className="inline-flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-neon/15 neon-border">
              <Activity className="h-4 w-4 text-neon" />
            </span>
            <span className="font-bold tracking-tight">Clinic<span className="text-neon">Flow</span></span>
          </Link>
          <button className="lg:hidden text-muted-foreground" onClick={() => setOpen(false)}>
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="p-3 space-y-1">
          {items.map((item) => {
            const Icon = item.icon;
            const active = path === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all ${
                  active
                    ? "bg-neon/15 text-neon neon-border"
                    : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="absolute bottom-0 left-0 right-0 p-3 border-t border-border/60">
          <button
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all"
          >
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      </aside>

      {open && <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setOpen(false)} />}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border/60 bg-background/70 px-4 sm:px-6 backdrop-blur-xl">
          <button className="lg:hidden text-muted-foreground" onClick={() => setOpen(true)}>
            <Menu className="h-5 w-5" />
          </button>

          {/* Clinic switcher */}
          <div className="relative">
            <button
              onClick={() => setClinicOpen((v) => !v)}
              className="glass-card flex items-center gap-2 px-3 py-2 text-sm hover:bg-white/5"
            >
              <Building2 className="h-4 w-4 text-gold" />
              <span className="hidden sm:inline">{activeClinic?.name}</span>
              <span className="text-muted-foreground hidden sm:inline">· {activeClinic?.city}</span>
              <ChevronDown className="h-3 w-3 text-muted-foreground" />
            </button>
            <AnimatePresence>
              {clinicOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                  className="absolute left-0 top-full mt-2 w-64 glass-card gold-border p-1 z-30"
                >
                  {clinics.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => { setActiveClinic(c.id); setClinicOpen(false); toast.success(`Switched to ${c.name}`); }}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm hover:bg-white/5 ${c.id === activeClinicId ? "text-gold" : ""}`}
                    >
                      <span>{c.name}</span>
                      <span className="text-xs text-muted-foreground">{c.city}</span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="ml-auto flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-sm font-medium">{user?.name}</div>
              <div className="text-xs text-muted-foreground">{role}</div>
            </div>
            <div className="grid h-9 w-9 place-items-center rounded-full bg-neon/20 text-neon font-semibold">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <motion.main
          key={path}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="flex-1 px-4 sm:px-6 lg:px-8 py-6"
        >
          <Outlet />
        </motion.main>
      </div>
    </div>
  );
}
