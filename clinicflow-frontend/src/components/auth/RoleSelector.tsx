import { motion } from "framer-motion";
import { Stethoscope, User } from "lucide-react";
import type { Role } from "@/context/AuthContext";

interface Props {
  value: Role | null;
  onChange: (r: Role) => void;
}

const options: { role: Role; icon: React.ElementType; title: string; desc: string; accent: "neon" | "gold" }[] = [
  { role: "PATIENT", icon: User, title: "I am a Patient", desc: "Book appointments, view prescriptions", accent: "neon" },
  { role: "DOCTOR", icon: Stethoscope, title: "I am a Doctor", desc: "Manage patients, write prescriptions", accent: "gold" },
];

export function RoleSelector({ value, onChange }: Props) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {options.map((opt) => {
        const Icon = opt.icon;
        const selected = value === opt.role;
        return (
          <motion.button
            key={opt.role}
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onChange(opt.role)}
            className={`glass-card p-4 text-left transition-all ${
              selected
                ? opt.accent === "neon" ? "neon-border" : "gold-border"
                : "hover:bg-white/5"
            }`}
          >
            <Icon className={`h-6 w-6 mb-2 ${selected ? (opt.accent === "neon" ? "text-neon" : "text-gold") : "text-muted-foreground"}`} />
            <div className="text-sm font-semibold">{opt.title}</div>
            <div className="text-xs text-muted-foreground mt-0.5">{opt.desc}</div>
          </motion.button>
        );
      })}
    </div>
  );
}
