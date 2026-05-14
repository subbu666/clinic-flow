import { useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { AuthCard } from "@/components/auth/AuthCard";
import { OTPInput } from "@/components/ui/OTPInput";
import { NeonButton } from "@/components/ui/NeonButton";
import { GlassModal } from "@/components/modals/GlassModal";
import { authService } from "@/services/authService";
import { useCountdown } from "@/hooks/useCountdown";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { PartyPopper } from "lucide-react";

export function OTPVerificationPage() {
  const nav = useNavigate();
  const search = useSearch({ strict: false }) as { email?: string };
  const email = search.email ?? "";
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const { seconds, finished, restart } = useCountdown(60);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) return toast.warning("Enter all 6 digits");
    setLoading(true);
    try {
      await authService.verifyOtp({ email, otp });
      setSuccess(true);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    await authService.resendOtp(email);
    restart(60);
    toast.success("OTP resent (hint: 123456)");
  };

  return (
    <>
      <AuthCard title="Verify your email" subtitle={`Enter the 6-digit code sent to ${email || "your email"}`}>
        <form onSubmit={submit} className="space-y-6">
          <OTPInput value={otp} onChange={setOtp} />
          <div className="text-center text-xs text-muted-foreground">
            {finished ? (
              <button type="button" onClick={resend} className="text-neon hover:underline">
                Resend code
              </button>
            ) : (
              <>Resend available in <span className="text-neon">{seconds}s</span></>
            )}
          </div>
          <NeonButton variant="neon" loading={loading} fullWidth type="submit">Verify</NeonButton>
          <p className="text-center text-[11px] text-muted-foreground">Demo OTP: <span className="text-gold">123456</span></p>
        </form>
      </AuthCard>

      <GlassModal open={success} onClose={() => nav({ to: "/login" })} variant="gold" size="sm">
        <motion.div
          initial={{ scale: 0, rotate: -10 }} animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 260 }}
          className="grid place-items-center text-center"
        >
          <PartyPopper className="h-12 w-12 text-gold mb-3" />
          <h3 className="text-2xl font-bold gradient-text-gold">Account Created Successfully 🎉</h3>
          <p className="mt-2 text-sm text-muted-foreground">Your ClinicFlow account is ready.</p>
          <NeonButton variant="gold" className="mt-6" onClick={() => nav({ to: "/login" })}>
            Go to Login
          </NeonButton>
        </motion.div>
      </GlassModal>
    </>
  );
}
