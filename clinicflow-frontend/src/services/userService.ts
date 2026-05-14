import api from "./api";

// ── Types ────────────────────────────────────────────────────────────────────

export interface PatientRecord {
  id: string;
  name: string;
  age: number;
  gender: "M" | "F";
  lastVisit: string;
  diagnosis: string;
  history: {
    date: string;
    note: string;
    doctor: string;
  }[];
}

export interface EMRHistoryEntry {
  diagnosis: string;
  treatment: string;
  notes?: string;
}

export interface Medicine {
  name: string;
  dose: string;
  frequency: string;
  duration: string;
}

export interface Prescription {
  id: string;
  patientName: string;
  diagnosis: string;
  medicines: Medicine[];
  notes?: string;
  createdAt: string;
}

export interface AISuggestResponse {
  success: boolean;
  data: {
    medicines: Medicine[];
    disclaimer: string;
  };
}

export interface BillItem {
  label: string;
  amount: number;
}

export interface Bill {
  id: string;
  patientName: string;
  items: BillItem[];
  insurance: boolean;
  insuranceCoverage: number;
  total: number;
  createdAt: string;
}

export interface ProfilePatch {
  name?: string;
  email?: string;
}

// ── Backend envelope helpers ─────────────────────────────────────────────────

interface ApiList<T> {
  success: boolean;
  data: T[];
  count: number;
}

interface ApiSingle<T> {
  success: boolean;
  data: T;
}

// ── User / Patient / EMR / Prescription / Billing Service ────────────────────

export const userService = {
  // ── Patients ──────────────────────────────────────────────────────────────

  /**
   * GET /patients
   * Lists all patients. Doctor role only.
   */
  async listPatients(): Promise<PatientRecord[]> {
    const { data } = await api.get<ApiList<PatientRecord>>("/patients");
    return data.data;
  },

  /**
   * GET /patients/:id
   * Returns a single patient with their full EMR history. Doctor role only.
   */
  async getPatient(id: string): Promise<PatientRecord | null> {
    const { data } = await api.get<ApiSingle<PatientRecord>>(`/patients/${id}`);
    return data.data ?? null;
  },

  /**
   * GET /patients/my-records
   * Returns the logged-in patient's own EMR. Patient role only.
   */
  async getMyRecords(): Promise<PatientRecord | null> {
    const { data } = await api.get<ApiSingle<PatientRecord>>("/patients/my-records");
    return data.data ?? null;
  },

  /**
   * POST /patients/:id/emr
   * Creates or updates the EMR for a patient. Doctor role only.
   */
  async upsertEMR(
    patientId: string,
    input: {
      name: string;
      age: number;
      gender: "Male" | "Female";
      historyEntry: EMRHistoryEntry;
    },
  ): Promise<PatientRecord> {
    const { data } = await api.post<ApiSingle<PatientRecord>>(`/patients/${patientId}/emr`, input);
    return data.data;
  },

  // ── Prescriptions ─────────────────────────────────────────────────────────

  /**
   * POST /prescriptions
   * Creates a prescription manually. Doctor role only.
   * Pass `useAI: true` to let Groq suggest medicines based on the diagnosis —
   * the backend still saves the prescription after doctor review.
   */
  async createPrescription(input: {
    patientName: string;
    diagnosis: string;
    medicines?: Medicine[]; // required when useAI is false / omitted
    notes?: string;
    useAI?: boolean;
  }): Promise<Prescription> {
    const { data } = await api.post<ApiSingle<Prescription>>("/prescriptions", input);
    return data.data;
  },

  /**
   * POST /prescriptions/ai-suggest
   * Asks Groq to suggest medicines for a given diagnosis.
   * Returns suggestions for doctor review — does NOT save a prescription.
   * Doctor role only.
   */
  async aiSuggestMedicines(input: {
    patientName: string;
    diagnosis: string;
    notes?: string;
  }): Promise<{ medicines: Medicine[]; disclaimer: string }> {
    const { data } = await api.post<AISuggestResponse>("/prescriptions/ai-suggest", input);
    return data.data;
  },

  /**
   * GET /prescriptions
   * Lists prescriptions.
   * - Doctors see their own created prescriptions.
   * - Patients see prescriptions assigned to them.
   * (Backend scopes by JWT role.)
   */
  async listPrescriptions(): Promise<Prescription[]> {
    const { data } = await api.get<ApiList<Prescription>>("/prescriptions");
    return data.data;
  },

  /**
   * GET /prescriptions/:id
   * Returns a single prescription by ID.
   */
  async getPrescription(id: string): Promise<Prescription> {
    const { data } = await api.get<ApiSingle<Prescription>>(`/prescriptions/${id}`);
    return data.data;
  },

  // ── Billing ───────────────────────────────────────────────────────────────

  /**
   * POST /bills
   * Creates a new bill. Doctor role only.
   * Total is calculated on the backend factoring in insurance coverage.
   */
  async createBill(input: {
    patientName: string;
    patientId: string;
    items: BillItem[];
    insurance: boolean;
    insuranceCoverage: number; // percentage, e.g. 80 means 80 % covered
  }): Promise<Bill> {
    const { data } = await api.post<ApiSingle<Bill>>("/bills", input);
    return data.data;
  },

  /**
   * GET /bills
   * Lists bills.
   * - Doctors see bills they created.
   * - Patients see their own bills.
   * (Backend scopes by JWT role.)
   */
  async listBills(): Promise<Bill[]> {
    const { data } = await api.get<ApiList<Bill>>("/bills");
    return data.data;
  },

  /**
   * GET /bills/:id
   * Returns a single bill by ID.
   */
  async getBill(id: string): Promise<Bill> {
    const { data } = await api.get<ApiSingle<Bill>>(`/bills/${id}`);
    return data.data;
  },

  // ── Profile / Settings ────────────────────────────────────────────────────

  /**
   * PATCH /auth/me  (reuses auth namespace — adjust if your backend differs)
   * Updates the current user's name and/or email.
   */
  async updateProfile(patch: ProfilePatch): Promise<{ success: boolean; data: ProfilePatch }> {
    const { data } = await api.patch<{ success: boolean; data: ProfilePatch }>("/auth/me", patch);
    return data;
  },

  /**
   * PATCH /auth/me/password
   * Changes the current user's password.
   */
  async changePassword(input: {
    currentPassword: string;
    newPassword: string;
  }): Promise<{ success: boolean; message: string }> {
    const { data } = await api.patch<{ success: boolean; message: string }>(
      "/auth/me/password",
      input,
    );
    return data;
  },
};
