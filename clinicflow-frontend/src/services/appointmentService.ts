import api from "./api";

// ── Types ────────────────────────────────────────────────────────────────────

export type AppointmentStatus = "PENDING" | "CONFIRMED" | "COMPLETED" | "NO_SHOW" | "REJECTED";

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  city: string;
  clinic: string;
  rating: number;
  experience: number;
  fee: number;
}

export interface Slot {
  slot: string; // e.g. "09:30 AM"
  available: boolean;
}

export interface Appointment {
  id: string;
  doctorId: string;
  doctorName: string;
  patientId: string;
  patientName: string;
  date: string; // ISO string
  slot: string; // e.g. "10:30 AM"
  status: AppointmentStatus;
  reason?: string;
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

// ── Appointment Service ──────────────────────────────────────────────────────

export const appointmentService = {
  /**
   * GET /doctors?specialty=&city=
   * Returns all doctors, optionally filtered by specialty or city.
   */
  async listDoctors(filters?: { specialty?: string; city?: string }): Promise<Doctor[]> {
    const params: Record<string, string> = {};
    if (filters?.specialty) params.specialty = filters.specialty;
    if (filters?.city) params.city = filters.city;

    const { data } = await api.get<ApiList<Doctor>>("/doctors", { params });
    return data.data;
  },

  /**
   * GET /doctors/:id/slots?date=YYYY-MM-DD
   * Returns available and booked slots for a given doctor on a given date.
   */
  async getSlots(doctorId: string, date: string): Promise<Slot[]> {
    const { data } = await api.get<ApiList<Slot>>(`/doctors/${doctorId}/slots`, {
      params: { date },
    });
    return data.data;
  },

  /**
   * POST /appointments
   * Books a new appointment. Only PATIENT role can call this.
   */
  async book(input: {
    doctorId: string;
    date: string; // "YYYY-MM-DD"
    slot: string; // "09:30 AM"
    reason?: string;
  }): Promise<Appointment> {
    const { data } = await api.post<ApiSingle<Appointment>>("/appointments", input);
    return data.data;
  },

  /**
   * GET /appointments
   * Returns the current user's appointments (scoped by JWT on the backend —
   * patients see their own, doctors see their schedule).
   */
  async listMyAppointments(): Promise<Appointment[]> {
    const { data } = await api.get<ApiList<Appointment>>("/appointments");
    return data.data;
  },

  async getDoctorStats(): Promise<{
    todayCount: number;
    pendingCount: number;
    confirmedCount: number;
    completedCount: number;
    noShowCount: number;
    noShowRate: number;
    totalCount: number;
  }> {
    const { data } = await api.get("/appointments/stats");
    return data.data;
  },

  /**
   * GET /appointments/all
   * Returns ALL appointments for a doctor (doctor role only).
   */
  async listAllAppointments(): Promise<Appointment[]> {
    const { data } = await api.get<ApiList<Appointment>>("/appointments/all");
    return data.data;
  },

  /**
   * PATCH /appointments/:id/status
   * Updates the status of an appointment.
   * Patients can cancel (→ REJECTED), doctors can confirm / complete / mark no-show.
   */
  async updateStatus(
    id: string,
    status: AppointmentStatus,
  ): Promise<{ id: string; status: AppointmentStatus }> {
    const { data } = await api.patch<ApiSingle<{ id: string; status: AppointmentStatus }>>(
      `/appointments/${id}/status`,
      { status },
    );
    return data.data;
  },

  /**
   * DELETE /appointments/:id
   * Cancels / deletes an appointment.
   */
  async cancel(id: string): Promise<{ success: boolean; message: string }> {
    const { data } = await api.delete<{ success: boolean; message: string }>(`/appointments/${id}`);
    return data;
  },
};
