export type StrengthLevel = "Weak" | "Medium" | "Strong" | "Very Strong";

export interface PasswordCheck {
  score: 0 | 1 | 2 | 3 | 4;
  level: StrengthLevel;
  rules: { length: boolean; upper: boolean; lower: boolean; number: boolean; special: boolean };
  isAcceptable: boolean; // Strong or Very Strong required
}

export function checkPassword(pw: string): PasswordCheck {
  const rules = {
    length: pw.length >= 8,
    upper: /[A-Z]/.test(pw),
    lower: /[a-z]/.test(pw),
    number: /\d/.test(pw),
    special: /[^A-Za-z0-9]/.test(pw),
  };
  const passed = Object.values(rules).filter(Boolean).length;
  let score: PasswordCheck["score"] = 0;
  let level: StrengthLevel = "Weak";
  if (passed <= 2) { score = 1; level = "Weak"; }
  else if (passed === 3) { score = 2; level = "Medium"; }
  else if (passed === 4) { score = 3; level = "Strong"; }
  else if (passed === 5 && pw.length >= 12) { score = 4; level = "Very Strong"; }
  else if (passed === 5) { score = 3; level = "Strong"; }
  return { score, level, rules, isAcceptable: score >= 3 };
}

export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
