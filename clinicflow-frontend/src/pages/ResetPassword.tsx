import { useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { AuthCard } from "@/components/auth/AuthCard";
import { FloatingInput } from "@/components/ui/FloatingInput";
import { NeonButton } from "@/components/ui/NeonButton";
import { PasswordStrengthMeter } from "@/components/ui/PasswordStrengthMeter";
import { GlassModal } from "@/components/modals/GlassModal";
import { ErrorModal } from "@/components/modals/ErrorModal";
import { authService } from "@/services/authService";
import { checkPassword } from "@/utils/validators";
import { ShieldCheck } from "lucide-react";

export function ResetPasswordPage() {
  const nav = useNavigate();

  // Both email and resetToken are passed as search params from ForgotPassword
  const { email = "", resetToken = "" } = useSearch({ strict: false }) as {
    email?: string;
    resetToken?: string;
  };

  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [errorModal, setErrorModal] = useState<{
    open: boolean;
    title: string;
    message: string;
  }>({ open: false, title: "", message: "" });

  // Guard: if there's no resetToken (user navigated here directly), show nothing useful
  if (!resetToken) {
    return (
      <AuthCard title="Link expired" subtitle="Request a new reset code to continue">
        <NeonButton variant="neon" fullWidth onClick={() => nav({ to: "/forgot-password" })}>
          Request new code
        </NeonButton>
      </AuthCard>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!checkPassword(pw).isAcceptable) errs.pw = "Password must be Strong or Very Strong";
    if (pw !== confirm) errs.confirm = "Passwords don't match";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    try {
      await authService.resetPassword({ resetToken, password: pw });
      setDone(true);
    } catch (err) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;

      if (status === 400 || status === 401) {
        setErrorModal({
          open: true,
          title: "Reset link expired",
          message: "Your reset code has expired or already been used. Please request a new one.",
        });
      } else {
        setErrorModal({
          open: true,
          title: "Reset failed",
          message: msg || "Something went wrong. Please try again.",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AuthCard title="Reset password" subtitle="Choose a new strong password">
        <form onSubmit={submit} className="space-y-4">
          <FloatingInput
            label="New password"
            type="password"
            autoComplete="new-password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            error={errors.pw}
          />
          <PasswordStrengthMeter password={pw} />
          <FloatingInput
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            error={errors.confirm}
          />
          <NeonButton variant="neon" loading={loading} fullWidth type="submit">
            Reset password
          </NeonButton>
        </form>
      </AuthCard>

      {/* ── Success ─────────────────────────────────────────────────────────── */}
      <GlassModal open={done} onClose={() => nav({ to: "/login" })} variant="neon" size="sm">
        <div className="text-center">
          <ShieldCheck className="h-12 w-12 text-success mx-auto mb-3" />
          <h3 className="text-xl font-bold gradient-text-neon">Password reset!</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            You can now sign in with your new password.
          </p>
          <NeonButton variant="neon" className="mt-6" onClick={() => nav({ to: "/login" })}>
            Go to login
          </NeonButton>
        </div>
      </GlassModal>

      {/* ── Error ───────────────────────────────────────────────────────────── */}
      <ErrorModal
        open={errorModal.open}
        title={errorModal.title}
        message={errorModal.message}
        onClose={() => {
          setErrorModal((s) => ({ ...s, open: false }));
          // If the token is expired, send them back to start the flow again
          nav({ to: "/forgot-password" });
        }}
      />
    </>
  );
}
