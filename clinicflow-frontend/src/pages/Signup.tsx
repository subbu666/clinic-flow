import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { AuthCard } from "@/components/auth/AuthCard";
import { FloatingInput } from "@/components/ui/FloatingInput";
import { NeonButton } from "@/components/ui/NeonButton";
import { PasswordStrengthMeter } from "@/components/ui/PasswordStrengthMeter";
import { RoleSelector } from "@/components/auth/RoleSelector";
import { authService } from "@/services/authService";
import { isEmail, checkPassword } from "@/utils/validators";
import type { Role } from "@/context/AuthContext";
import { toast } from "sonner";

export function SignupPage() {
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [role, setRole] = useState<Role | null>(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = "Full name is required";
    if (!isEmail(email)) errs.email = "Valid email required";
    const pwCheck = checkPassword(pw);
    if (!pwCheck.isAcceptable) errs.pw = "Password must be Strong or Very Strong";
    if (pw !== confirm) errs.confirm = "Passwords don't match";
    if (!role) errs.role = "Select a role";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    try {
      await authService.signup({ name, email, password: pw, role: role! });
      toast.success("Account created. Verify your email.");
      nav({ to: "/otp-verification", search: { email } as never });
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard title="Create your account" subtitle="Join ClinicFlow as a patient or doctor">
      <form onSubmit={submit} className="space-y-4">
        <FloatingInput label="Full name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
        <FloatingInput label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
        <FloatingInput label="Password" type="password" value={pw} onChange={(e) => setPw(e.target.value)} error={errors.pw} />
        <PasswordStrengthMeter password={pw} />
        <FloatingInput label="Confirm password" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} />

        <div className="space-y-1">
          <RoleSelector value={role} onChange={setRole} />
          {errors.role && <p className="px-1 text-xs text-destructive">{errors.role}</p>}
        </div>

        <NeonButton variant="neon" loading={loading} fullWidth type="submit">Create account</NeonButton>

        <p className="text-center text-xs text-muted-foreground">
          Already have an account?{" "}
          <Link to="/login" className="text-neon hover:underline">Sign in</Link>
        </p>
      </form>
    </AuthCard>
  );
}
