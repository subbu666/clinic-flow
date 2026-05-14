import { createFileRoute } from "@tanstack/react-router";
import { OTPVerificationPage } from "@/pages/OTPVerification";
export const Route = createFileRoute("/_auth/otp-verification")({
  component: OTPVerificationPage,
  validateSearch: (s: Record<string, unknown>) => ({ email: (s.email as string) || "" }),
});
