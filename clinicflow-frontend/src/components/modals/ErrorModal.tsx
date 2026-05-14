import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ShieldAlert } from "lucide-react";
import { NeonButton } from "@/components/ui/NeonButton";

interface ErrorModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  message: string;
}

/**
 * Themed error modal matching ClinicFlow's glassmorphism design system.
 * Uses the --destructive oklch token for its glow/icon accent.
 * Drop this in alongside GlassModal — it follows the same animation contract.
 */
export function ErrorModal({
  open,
  onClose,
  title = "Something went wrong",
  message,
}: ErrorModalProps) {
  // Keyboard dismiss
  useEffect(() => {
    const handler = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    if (open) window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0 bg-background/70 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Panel */}
          <motion.div
            initial={{ opacity: 0, scale: 0.93, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.93, y: 24 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="relative w-full max-w-sm glass-card p-7"
            style={{
              // Destructive red glow matching the --glow-neon / --glow-gold pattern
              boxShadow: "0 0 0 1px oklch(0.65 0.24 25 / 30%), 0 0 32px oklch(0.65 0.24 25 / 18%)",
            }}
          >
            {/* Close button */}
            <button
              onClick={onClose}
              aria-label="Close error dialog"
              className="absolute right-4 top-4 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex flex-col items-center gap-4 text-center">
              {/* Animated icon ring */}
              <motion.div
                initial={{ scale: 0, rotate: -20 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 350, damping: 20, delay: 0.05 }}
                className="relative flex h-20 w-20 items-center justify-center rounded-full"
                style={{
                  background: "oklch(0.65 0.24 25 / 12%)",
                  border: "1px solid oklch(0.65 0.24 25 / 25%)",
                }}
              >
                {/* Outer pulse ring */}
                <motion.span
                  className="absolute inset-0 rounded-full"
                  style={{ border: "1px solid oklch(0.65 0.24 25 / 20%)" }}
                  animate={{ scale: [1, 1.35], opacity: [0.6, 0] }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }}
                />
                <ShieldAlert
                  className="h-9 w-9"
                  style={{ color: "oklch(0.65 0.24 25)" }}
                  strokeWidth={1.5}
                />
              </motion.div>

              {/* Title */}
              <motion.h3
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="text-xl font-bold tracking-tight"
                style={{
                  background: "linear-gradient(135deg, oklch(0.75 0.22 25), oklch(0.85 0.16 40))",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                }}
              >
                {title}
              </motion.h3>

              {/* Message */}
              <motion.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                className="text-sm text-muted-foreground leading-relaxed px-2"
              >
                {message}
              </motion.p>

              {/* Divider */}
              <div className="w-full" style={{ height: "1px", background: "oklch(1 0 0 / 8%)" }} />

              {/* CTA */}
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="w-full"
              >
                <NeonButton variant="ghost" fullWidth onClick={onClose}>
                  Try again
                </NeonButton>
              </motion.div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
