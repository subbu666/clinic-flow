import api from "./api";
import type { Role, User } from "@/context/AuthContext";

// ── Response shape helpers ───────────────────────────────────────────────────

interface MessageResponse {
  success: boolean;
  message: string;
}

interface LoginResponse {
  success: boolean;
  message: string;
  user: User;
  token: string;
}

// ── Auth Service ─────────────────────────────────────────────────────────────

export const authService = {
  /**
   * POST /auth/signup
   * Registers a new account and triggers OTP email via Brevo.
   */
  async signup(input: {
    name: string;
    email: string;
    password: string;
    role: Role;
  }): Promise<MessageResponse> {
    const { data } = await api.post<MessageResponse>("/auth/signup", input);
    return data;
  },

  /**
   * POST /auth/verify-otp
   * Verifies the 6-digit OTP sent to the user's email.
   */
  async verifyOtp(input: { email: string; otp: string }): Promise<MessageResponse> {
    const { data } = await api.post<MessageResponse>("/auth/verify-otp", input);
    return data;
  },

  /**
   * POST /auth/resend-otp
   * Resends the OTP email. Backend throttles this.
   */
  async resendOtp(email: string): Promise<MessageResponse> {
    const { data } = await api.post<MessageResponse>("/auth/resend-otp", {
      email,
    });
    return data;
  },

  /**
   * POST /auth/login
   * Returns a 15-minute JWT access token on success.
   */
  async login(input: { email: string; password: string }): Promise<LoginResponse> {
    const { data } = await api.post<LoginResponse>("/auth/login", input);
    return data;
  },

  /**
   * POST /auth/forgot-password
   * Sends a password-reset link to the email (always returns 200 to avoid
   * leaking whether the address exists).
   */
  async forgotPassword(email: string): Promise<MessageResponse> {
    const { data } = await api.post<MessageResponse>("/auth/forgot-password", {
      email,
    });
    return data;
  },

  /**
   * POST /auth/reset-password
   * Resets the password using the token extracted from the reset link.
   * The backend expects the JWT reset token (from the email link query param)
   * in the request body together with the new password.
   */
  async resetPassword(input: { token: string; password: string }): Promise<MessageResponse> {
    const { data } = await api.post<MessageResponse>("/auth/reset-password", input);
    return data;
  },

  /**
   * GET /auth/me
   * Returns the currently authenticated user's profile (requires valid JWT).
   */
  async getMe(): Promise<{ success: boolean; data: User }> {
    const { data } = await api.get<{ success: boolean; data: User }>("/auth/me");
    return data;
  },
};
