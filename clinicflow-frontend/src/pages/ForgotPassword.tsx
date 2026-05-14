import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { AuthCard } from "@/components/auth/AuthCard";
import { FloatingInput } from "@/components/ui/FloatingInput";
import { OTPInput } from "@/components/ui/OTPInput";
import { NeonButton } from "@/components/ui/NeonButton";
import { authService } from "@/services/authService";
import { isEmail } from "@/utils/validators";
import { useCountdown } from "@/hooks/useCountdown";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft } from "lucide-react";

type Step = "email" | "otp";

const slideVariants = {
  enterRight: { opacity: 0, x: 32 },
  enterLeft: { opacity: 0, x: -32 },
  center: { opacity: 1, x: 0 },
  exitLeft: { opacity: 0, x: -32 },
  exitRight: { opacity: 0, x: 32 },
};

export function ForgotPasswordPage() {
  const nav = useNavigate();

  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [emailErr, setEmailErr] = useState<string>();
  const [otpErr, setOtpErr] = useState<string>();
  const [loading, setLoading] = useState(false);

  // Countdown starts only after OTP is sent; not autostarted
  const { seconds, finished, restart } = useCountdown(60, false);

  // ── Step 1: request OTP ────────────────────────────────────────────────────
  const sendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEmail(email)) return setEmailErr("Enter a valid email address");
    setEmailErr(undefined);
    setLoading(true);
    try {
      await authService.forgotPassword(email);
      setStep("otp");
      restart(60);
    } catch (err) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setEmailErr(msg || "Failed to send code. Try again.");
    } finally {
      setLoading(false);
    }
  };

  // ── Step 2: verify OTP → get resetToken → go to reset page ────────────────
  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.replace(/\s/g, "").length < 6) return setOtpErr("Enter all 6 digits");
    setOtpErr(undefined);
    setLoading(true);
    try {
      const { resetToken } = await authService.verifyResetOtp({ email, otp });
      // Navigate; search params carry the credentials for the next step
      nav({ to: "/reset-password", search: { email, resetToken } });
    } catch (err) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setOtpErr(msg || "Invalid or expired code. Try again.");
      setOtp("");
    } finally {
      setLoading(false);
    }
  };

  // ── Resend ─────────────────────────────────────────────────────────────────
  const resend = async () => {
    try {
      await authService.forgotPassword(email);
      restart(60);
      setOtp("");
      setOtpErr(undefined);
    } catch {
      /* silent — user can try again when timer allows */
    }
  };

  // ── Subtitles ──────────────────────────────────────────────────────────────
  const subtitle =
    step === "email"
      ? "Enter your email to receive a 6-digit reset code"
      : `We sent a 6-digit code to ${email}`;

  const title = step === "email" ? "Forgot password" : "Check your email";

  return (
    <AuthCard title={title} subtitle={subtitle}>
      <AnimatePresence mode="wait" initial={false}>
        {step === "email" ? (
          <motion.form
            key="email"
            variants={slideVariants}
            initial="enterLeft"
            animate="center"
            exit="exitLeft"
            transition={{ duration: 0.22, ease: "easeInOut" }}
            onSubmit={sendOtp}
            className="space-y-4"
          >
            <FloatingInput
              label="Email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setEmailErr(undefined);
              }}
              error={emailErr}
            />

            <NeonButton variant="neon" loading={loading} fullWidth type="submit">
              Send reset code
            </NeonButton>

            <p className="text-center text-xs text-muted-foreground">
              Remembered?{" "}
              <Link to="/login" className="text-neon hover:underline">
                Back to login
              </Link>
            </p>
          </motion.form>
        ) : (
          <motion.form
            key="otp"
            variants={slideVariants}
            initial="enterRight"
            animate="center"
            exit="exitRight"
            transition={{ duration: 0.22, ease: "easeInOut" }}
            onSubmit={verifyOtp}
            className="space-y-6"
          >
            {/* OTP boxes */}
            <OTPInput value={otp} onChange={setOtp} autoFocus />

            {/* Inline error */}
            {otpErr && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center text-xs text-destructive"
              >
                {otpErr}
              </motion.p>
            )}

            {/* Resend / countdown */}
            <div className="text-center text-xs text-muted-foreground">
              {finished ? (
                <button
                  type="button"
                  onClick={resend}
                  className="text-neon hover:underline font-medium"
                >
                  Resend code
                </button>
              ) : (
                <span>
                  Resend in{" "}
                  <span className="text-neon font-semibold tabular-nums">
                    0:{String(seconds).padStart(2, "0")}
                  </span>
                </span>
              )}
            </div>

            <NeonButton variant="neon" loading={loading} fullWidth type="submit">
              Verify code
            </NeonButton>

            {/* Back — lets user correct their email */}
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setOtp("");
                setOtpErr(undefined);
              }}
              className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mx-auto transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Wrong email? Go back
            </button>
          </motion.form>
        )}
      </AnimatePresence>
    </AuthCard>
  );
}
