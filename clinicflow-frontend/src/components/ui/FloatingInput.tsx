import { forwardRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Eye, EyeOff } from "lucide-react";

interface Props extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export const FloatingInput = forwardRef<HTMLInputElement, Props>(
  ({ label, error, className, type = "text", ...props }, ref) => {
    const [show, setShow] = useState(false);
    const isPassword = type === "password";
    const inputType = isPassword ? (show ? "text" : "password") : type;

    return (
      <div className="space-y-1">
        <div className={cn(
          "relative rounded-xl glass-card transition-all focus-within:neon-border",
          error && "border-destructive/60"
        )}>
          <input
            ref={ref}
            type={inputType}
            placeholder=" "
            className={cn(
              "peer w-full bg-transparent px-4 pt-5 pb-2 text-sm text-foreground outline-none placeholder-transparent",
              isPassword && "pr-10",
              className
            )}
            {...props}
          />
          <label className="pointer-events-none absolute left-4 top-1.5 text-[10px] uppercase tracking-wide text-muted-foreground transition-all peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-sm peer-placeholder-shown:normal-case peer-focus:top-1.5 peer-focus:text-[10px] peer-focus:uppercase peer-focus:text-neon">
            {label}
          </label>
          {isPassword && (
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              tabIndex={-1}
            >
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          )}
        </div>
        {error && <p className="px-1 text-xs text-destructive">{error}</p>}
      </div>
    );
  }
);
FloatingInput.displayName = "FloatingInput";
