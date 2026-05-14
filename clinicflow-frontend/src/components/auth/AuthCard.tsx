import { motion } from "framer-motion";

export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="glass-card neon-border w-full max-w-md p-7 sm:p-9"
    >
      <div className="mb-6">
        <h1 className="text-2xl font-bold gradient-text-neon">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {children}
    </motion.div>
  );
}
