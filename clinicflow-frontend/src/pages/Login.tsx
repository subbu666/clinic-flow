import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { AuthCard } from "@/components/auth/AuthCard";
import { FloatingInput } from "@/components/ui/FloatingInput";
import { NeonButton } from "@/components/ui/NeonButton";
import { GlassModal } from "@/components/modals/GlassModal";
import { ErrorModal } from "@/components/modals/ErrorModal";
import { authService } from "@/services/authService";
import { useAuth } from "@/context/AuthContext";
import { isEmail } from "@/utils/validators";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import type { AxiosError } from "axios";

// ── helpers ───────────────────────────────────────────────────────────────────

/** Maps HTTP status codes and common backend messages to friendly UI copy. */
function resolveError(err: unknown): { title: string; message: string } {
  const axiosErr = err as AxiosError<{ message?: string }>;
  const status = axiosErr?.response?.status;
  const backendMsg = axiosErr?.response?.data?.message;

  if (status === 401 || backendMsg?.toLowerCase().includes("invalid")) {
    return {
      title: "Invalid credentials",
      message: "The email or password you entered is incorrect. Please double-check and try again.",
    };
  }
  if (status === 403 || backendMsg?.toLowerCase().includes("verify")) {
    return {
      title: "Email not verified",
      message:
        "Your account hasn't been verified yet. Check your inbox for the OTP email and complete verification.",
    };
  }
  if (status === 404 || backendMsg?.toLowerCase().includes("not found")) {
    return {
      title: "Account not found",
      message: "We couldn't find an account with that email. Please sign up to create one.",
    };
  }
  if (status && status >= 500) {
    return {
      title: "Server error",
      message: "Our servers ran into an issue. Please wait a moment and try again.",
    };
  }
  if (!axiosErr?.response) {
    return {
      title: "No connection",
      message: "Couldn't reach the server. Check your internet connection and try again.",
    };
  }
  return {
    title: "Sign-in failed",
    message: backendMsg || axiosErr?.message || "An unexpected error occurred.",
  };
}

// ── component ─────────────────────────────────────────────────────────────────

export function LoginPage() {
  const nav = useNavigate();
  const { setSession } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);

  // Welcome modal (success)
  const [welcome, setWelcome] = useState<string | null>(null);

  // Error modal
  const [errorModal, setErrorModal] = useState<{
    open: boolean;
    title: string;
    message: string;
  }>({ open: false, title: "", message: "" });

  // Inline field errors
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Client-side validation
    const errs: typeof errors = {};
    if (!isEmail(email)) errs.email = "Enter a valid email";
    if (!password) errs.password = "Password is required";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    try {
      const res = await authService.login({ email, password });
      setSession(res);
      setWelcome(res.user.name);
      setTimeout(() => nav({ to: "/dashboard" }), 1600);
    } catch (err) {
      const { title, message } = resolveError(err);
      setErrorModal({ open: true, title, message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AuthCard title="Welcome back" subtitle="Sign in to your ClinicFlow account">
        <form onSubmit={submit} className="space-y-4">
          <FloatingInput
            label="Email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
          />
          <FloatingInput
            label="Password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
          />

          <div className="flex items-center justify-between text-xs">
            <label className="flex items-center gap-2 text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="accent-[oklch(0.85_0.18_210)]"
              />
              Remember me
            </label>
            <Link to="/forgot-password" className="text-neon hover:underline">
              Forgot password?
            </Link>
          </div>

          <NeonButton variant="neon" loading={loading} fullWidth type="submit">
            Sign in
          </NeonButton>

          <p className="text-center text-xs text-muted-foreground">
            Don't have an account?{" "}
            <Link to="/signup" className="text-neon hover:underline">
              Create one
            </Link>
          </p>
        </form>
      </AuthCard>

      {/* ── Success: welcome modal ────────────────────────────────────────── */}
      <GlassModal open={!!welcome} onClose={() => setWelcome(null)} variant="neon" size="sm">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 300 }}
          className="grid place-items-center"
        >
          <Sparkles className="h-12 w-12 text-neon mb-3" />
          <h3 className="text-2xl font-bold gradient-text-neon">Welcome back</h3>
          <p className="mt-1 text-muted-foreground">{welcome} 👋</p>
        </motion.div>
      </GlassModal>

      {/* ── Error modal ───────────────────────────────────────────────────── */}
      <ErrorModal
        open={errorModal.open}
        onClose={() => setErrorModal((s) => ({ ...s, open: false }))}
        title={errorModal.title}
        message={errorModal.message}
      />
    </>
  );
}
