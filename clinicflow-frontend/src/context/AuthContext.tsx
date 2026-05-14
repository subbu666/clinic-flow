import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Role = "PATIENT" | "DOCTOR";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarUrl?: string;
  clinicId?: string;
}

export interface Clinic {
  id: string;
  name: string;
  city: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  role: Role | null;
  clinics: Clinic[];
  activeClinicId: string | null;
  setSession: (payload: { user: User; token: string }) => void;
  setActiveClinic: (id: string) => void;
  updateUser: (patch: Partial<User>) => void;
  logout: () => void;
}

const defaultClinics: Clinic[] = [
  { id: "c1", name: "ClinicFlow Central", city: "Mumbai" },
  { id: "c2", name: "Northside Medical", city: "Bangalore" },
  { id: "c3", name: "Sunrise Care", city: "Delhi" },
];

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      role: null,
      clinics: defaultClinics,
      activeClinicId: defaultClinics[0].id,
      setSession: ({ user, token }) =>
        set({ user, token, role: user.role }),
      setActiveClinic: (id) => set({ activeClinicId: id }),
      updateUser: (patch) =>
        set((s) => (s.user ? { user: { ...s.user, ...patch } } : s)),
      logout: () => set({ user: null, token: null, role: null }),
    }),
    { name: "clinicflow-auth" }
  )
);
