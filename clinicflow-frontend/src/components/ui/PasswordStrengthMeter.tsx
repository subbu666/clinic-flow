import { motion } from "framer-motion";
import { checkPassword } from "@/utils/validators";
import { Check, X } from "lucide-react";

export function PasswordStrengthMeter({ password }: { password: string }) {
  const { score, level, rules } = checkPassword(password);
  const pct = (score / 4) * 100;
  const colors = ["bg-muted", "bg-destructive", "bg-warning", "bg-info", "bg-success"];
  const labelColor = ["text-muted-foreground","text-destructive","text-warning","text-info","text-success"][score];

  return (
    <div className="space-y-2">
      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
        <motion.div
          className={`h-full ${colors[score]}`}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>
      <div className="flex items-center justify-between text-xs">
        <span className={labelColor}>{password ? level : "Enter a password"}</span>
        <span className="text-muted-foreground">Min: Strong</span>
      </div>
      <ul className="grid grid-cols-2 gap-1 text-xs text-muted-foreground">
        <Rule ok={rules.length} label="8+ characters" />
        <Rule ok={rules.upper} label="Uppercase" />
        <Rule ok={rules.lower} label="Lowercase" />
        <Rule ok={rules.number} label="Number" />
        <Rule ok={rules.special} label="Special char" />
      </ul>
    </div>
  );
}

function Rule({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li className={`flex items-center gap-1.5 ${ok ? "text-success" : ""}`}>
      {ok ? <Check className="h-3 w-3" /> : <X className="h-3 w-3 opacity-50" />}
      {label}
    </li>
  );
}
