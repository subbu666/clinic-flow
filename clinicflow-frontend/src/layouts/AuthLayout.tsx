import { motion } from "framer-motion";
import { Outlet, Link } from "@tanstack/react-router";
import { Activity } from "lucide-react";

export function AuthLayout() {
  return (
    <div className="min-h-screen w-full flex flex-col">
      <header className="px-6 py-5 sm:px-10">
        <Link to="/" className="inline-flex items-center gap-2 group">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-neon/15 neon-border">
            <Activity className="h-5 w-5 text-neon" />
          </span>
          <span className="text-lg font-bold tracking-tight">
            Clinic<span className="text-neon">Flow</span>
          </span>
        </Link>
      </header>

      <main className="flex-1 grid place-items-center px-4 pb-12">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4 }}
          className="w-full flex justify-center"
        >
          <Outlet />
        </motion.div>
      </main>

      <footer className="px-6 py-4 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} ClinicFlow · Premium healthcare OS
      </footer>
    </div>
  );
}
