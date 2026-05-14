/**
 * AppRoutes — exported route map for documentation parity with the spec.
 * Actual routing is wired via TanStack Router file-based routes in src/routes/.
 * Editing this file does not change runtime routing; it is a manifest.
 */
export const AppRoutes = {
  public: {
    login: "/login",
    signup: "/signup",
    otpVerification: "/otp-verification",
    forgotPassword: "/forgot-password",
    resetPassword: "/reset-password",
  },
  protected: {
    dashboard: "/dashboard",
    bookAppointment: "/book-appointment",
    doctors: "/doctors",
    patients: "/patients",
    emr: "/emr",
    billing: "/billing",
    settings: "/settings",
  },
} as const;
