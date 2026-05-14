import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface Props extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "neon" | "gold" | "glass" | "ghost";
  loading?: boolean;
  fullWidth?: boolean;
}

export function NeonButton({
  variant = "neon", loading, fullWidth, className, children, disabled, ...props
}: Props) {
  const styles: Record<string, string> = {
    neon: "bg-neon text-neon-foreground hover:brightness-110 neon-border",
    gold: "bg-gold text-gold-foreground hover:brightness-110 gold-border",
    glass: "glass-card text-foreground hover:bg-white/10",
    ghost: "text-foreground hover:bg-white/5",
  };
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      whileHover={{ y: -1 }}
      transition={{ type: "spring", stiffness: 400, damping: 22 }}
      className={cn(
        "relative inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-50",
        fullWidth && "w-full",
        styles[variant],
        className
      )}
      disabled={disabled || loading}
      {...(props as React.ComponentProps<typeof motion.button>)}
    >
      {loading && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </motion.button>
  );
}
