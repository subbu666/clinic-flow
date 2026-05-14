import { useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { userService } from "@/services/userService";
import { FloatingInput } from "@/components/ui/FloatingInput";
import { NeonButton } from "@/components/ui/NeonButton";
import { PasswordStrengthMeter } from "@/components/ui/PasswordStrengthMeter";
import { checkPassword } from "@/utils/validators";
import { toast } from "sonner";
import { User as UserIcon, KeyRound } from "lucide-react";

export function SettingsPage() {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  const saveProfile = async () => {
    setSavingProfile(true);
    try {
      await userService.updateProfile({ name, email });
      updateUser({ name, email });
      toast.success("Profile updated");
    } finally { setSavingProfile(false); }
  };

  const changePw = async () => {
    if (!checkPassword(next).isAcceptable) return toast.warning("New password must be Strong or Very Strong");
    if (next !== confirm) return toast.warning("Passwords don't match");
    setSavingPw(true);
    try {
      await userService.changePassword({ current, next });
      toast.success("Password changed");
      setCurrent(""); setNext(""); setConfirm("");
    } finally { setSavingPw(false); }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage your account and security.</p>
      </div>

      <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} className="glass-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <UserIcon className="h-4 w-4 text-neon" />
          <h2 className="font-semibold">Profile</h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <FloatingInput label="Full name" value={name} onChange={(e) => setName(e.target.value)} />
          <FloatingInput label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <NeonButton variant="neon" loading={savingProfile} onClick={saveProfile}>Save changes</NeonButton>
      </motion.div>

      <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{delay:0.05}} className="glass-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-gold" />
          <h2 className="font-semibold">Change password</h2>
        </div>
        <FloatingInput label="Current password" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} />
        <FloatingInput label="New password" type="password" value={next} onChange={(e) => setNext(e.target.value)} />
        <PasswordStrengthMeter password={next} />
        <FloatingInput label="Confirm new password" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <NeonButton variant="gold" loading={savingPw} onClick={changePw}>Update password</NeonButton>
      </motion.div>
    </div>
  );
}
