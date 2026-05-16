import { useState, useEffect } from "react";
import { useSearch, useNavigate } from "@tanstack/react-router";
import { appointmentService, type Doctor, type Slot } from "@/services/appointmentService";
import { toast } from "sonner";

// ── Helpers ───────────────────────────────────────────────────────────────────
function toYMD(d: Date) {
  return d.toISOString().split("T")[0];
}

function today() {
  return toYMD(new Date());
}

function formatDisplayDate(ymd: string) {
  return new Date(ymd + "T12:00:00").toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Build next-7-days tab strip */
function buildDateRange(): { ymd: string; label: string; sub: string }[] {
  const result = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    result.push({
      ymd: toYMD(d),
      label:
        i === 0
          ? "Today"
          : i === 1
            ? "Tomorrow"
            : d.toLocaleDateString("en-IN", { weekday: "short" }),
      sub: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
    });
  }
  return result;
}

// ── Slot grid ─────────────────────────────────────────────────────────────────
function SlotGrid({
  slots,
  selected,
  onSelect,
}: {
  slots: (string | Slot)[];
  selected: string;
  onSelect: (s: string) => void;
}) {
  // Normalise: backend currently returns string[] from generateTimeSlots
  const normalised: { label: string; available: boolean }[] = slots.map((s) =>
    typeof s === "string"
      ? { label: s, available: true }
      : { label: s.slot, available: s.available },
  );

  if (!normalised.length) {
    return (
      <div className="cf-no-slots">
        <svg
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
          <path d="M8 15h.01M12 15h.01M16 15h.01" />
        </svg>
        <p>No slots available for this date</p>
      </div>
    );
  }

  return (
    <div className="cf-slot-grid">
      {normalised.map(({ label, available }) => (
        <button
          key={label}
          disabled={!available}
          onClick={() => onSelect(label)}
          className={`cf-slot${selected === label ? " cf-slot-selected" : ""}${!available ? " cf-slot-booked" : ""}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

// ── Doctor summary strip ──────────────────────────────────────────────────────
function DoctorStrip({ doctor }: { doctor: Doctor }) {
  const initials = doctor.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="cf-doctor-strip">
      <div className="cf-strip-avatar">{initials}</div>
      <div>
        <p className="cf-strip-name">Dr. {doctor.name}</p>
        <p className="cf-strip-sub">
          {doctor.specialty ?? "General Medicine"} · {doctor.city ?? "—"}
        </p>
      </div>
      <div className="cf-strip-fee">
        <span className="cf-fee-label">Consultation fee</span>
        <span className="cf-fee-amount">₹{doctor.fee ?? 500}</span>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export function BookAppointmentPage() {
  const navigate = useNavigate();
  // TanStack Router search params — doctorId may be pre-filled from /doctors
  const search = useSearch({ from: "/_app/book-appointment" }) as { doctorId?: string };

  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(today());
  const [slots, setSlots] = useState<(string | Slot)[]>([]);
  const [selectedSlot, setSelectedSlot] = useState("");
  const [reason, setReason] = useState("");
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [booking, setBooking] = useState(false);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [step, setStep] = useState<"doctor" | "slot" | "confirm">("doctor");

  const dateRange = buildDateRange();

  // Load doctors
  useEffect(() => {
    (async () => {
      try {
        const data = await appointmentService.listDoctors();
        setDoctors(data);
        // Pre-select if coming from /doctors page
        if (search.doctorId) {
          const pre = data.find((d) => d.id === search.doctorId);
          if (pre) {
            setSelectedDoctor(pre);
            setStep("slot");
          }
        }
      } catch {
        toast.error("Failed to load doctors");
      } finally {
        setDoctorsLoading(false);
      }
    })();
  }, []);

  // Load slots when doctor or date changes
  useEffect(() => {
    if (!selectedDoctor || !selectedDate) return;
    (async () => {
      setSlotsLoading(true);
      setSelectedSlot("");
      try {
        const data = await appointmentService.getSlots(selectedDoctor.id, selectedDate);
        setSlots(data);
      } catch {
        toast.error("Failed to load slots");
        setSlots([]);
      } finally {
        setSlotsLoading(false);
      }
    })();
  }, [selectedDoctor, selectedDate]);

  const handleBook = async () => {
    if (!selectedDoctor || !selectedDate || !selectedSlot || !reason.trim()) {
      toast.error("Please fill all fields");
      return;
    }
    setBooking(true);
    try {
      await appointmentService.book({
        doctorId: selectedDoctor.id,
        date: selectedDate,
        slot: selectedSlot,
        reason: reason.trim(),
      });
      toast.success("Appointment booked successfully!");
      navigate({ to: "/dashboard" });
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Booking failed. Please try again.";
      toast.error(msg);
    } finally {
      setBooking(false);
    }
  };

  const canProceedToConfirm = selectedDoctor && selectedDate && selectedSlot;

  return (
    <>
      <style>{`
        .cf-book-page { padding: 2rem 0; max-width: 900px; }
        .cf-page-title {
          font-size: 1.75rem;
          font-weight: 700;
          color: #0f172a;
          letter-spacing: -0.03em;
          margin: 0 0 1.75rem;
        }

        /* Stepper */
        .cf-stepper {
          display: flex;
          align-items: center;
          gap: 0;
          margin-bottom: 2rem;
        }
        .cf-step {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.82rem;
          font-weight: 600;
          color: #94a3b8;
        }
        .cf-step.active { color: #6366f1; }
        .cf-step.done { color: #22c55e; }
        .cf-step-num {
          width: 26px;
          height: 26px;
          border-radius: 50%;
          background: #f1f5f9;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.75rem;
          font-weight: 700;
          flex-shrink: 0;
          transition: background 0.2s, color 0.2s;
        }
        .cf-step.active .cf-step-num { background: #6366f1; color: #fff; }
        .cf-step.done .cf-step-num { background: #dcfce7; color: #15803d; }
        .cf-step-connector {
          flex: 1;
          height: 1px;
          background: #e2e8f0;
          margin: 0 0.75rem;
        }
        .cf-step-connector.done { background: #86efac; }

        /* Panel */
        .cf-panel {
          background: #fff;
          border: 1px solid #f1f5f9;
          border-radius: 16px;
          padding: 1.5rem;
          margin-bottom: 1.25rem;
          box-shadow: 0 1px 3px rgba(0,0,0,0.04);
        }
        .cf-panel-title {
          font-size: 0.85rem;
          font-weight: 700;
          color: #64748b;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          margin: 0 0 1rem;
        }

        /* Doctor picker */
        .cf-doctor-select {
          width: 100%;
          padding: 0.65rem 2rem 0.65rem 0.85rem;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          font-size: 0.9rem;
          color: #0f172a;
          background: #f8fafc;
          appearance: none;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: right 0.75rem center;
          cursor: pointer;
          transition: border-color 0.15s;
        }
        .cf-doctor-select:focus { outline: none; border-color: #6366f1; }

        /* Doctor strip (selected doctor summary) */
        .cf-doctor-strip {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 0.875rem 1rem;
          background: #f8fafc;
          border: 1px solid #e0e7ff;
          border-radius: 12px;
          margin-bottom: 1rem;
        }
        .cf-strip-avatar {
          width: 44px;
          height: 44px;
          border-radius: 50%;
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          color: #fff;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 0.9rem;
          flex-shrink: 0;
        }
        .cf-strip-name { font-weight: 700; color: #0f172a; font-size: 0.9rem; margin: 0 0 2px; }
        .cf-strip-sub { color: #64748b; font-size: 0.8rem; margin: 0; }
        .cf-strip-fee { margin-left: auto; text-align: right; }
        .cf-fee-label { display: block; font-size: 0.72rem; color: #94a3b8; }
        .cf-fee-amount { font-size: 1.05rem; font-weight: 700; color: #6366f1; }

        /* Date tabs */
        .cf-date-tabs {
          display: flex;
          gap: 0.5rem;
          overflow-x: auto;
          padding-bottom: 4px;
          scrollbar-width: none;
        }
        .cf-date-tabs::-webkit-scrollbar { display: none; }
        .cf-date-tab {
          flex-shrink: 0;
          padding: 0.5rem 0.875rem;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          background: #fff;
          cursor: pointer;
          text-align: center;
          transition: all 0.15s;
          min-width: 64px;
        }
        .cf-date-tab:hover { border-color: #c7d2fe; }
        .cf-date-tab.active {
          background: #6366f1;
          border-color: #6366f1;
          color: #fff;
        }
        .cf-date-tab-label { display: block; font-size: 0.72rem; font-weight: 600; }
        .cf-date-tab-sub { display: block; font-size: 0.78rem; font-weight: 700; margin-top: 1px; }

        /* Slot grid */
        .cf-slot-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(90px, 1fr));
          gap: 0.5rem;
        }
        .cf-slot {
          padding: 0.5rem 0.25rem;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          background: #f8fafc;
          font-size: 0.78rem;
          font-weight: 600;
          color: #334155;
          cursor: pointer;
          text-align: center;
          transition: all 0.15s;
        }
        .cf-slot:hover:not(:disabled) { border-color: #a5b4fc; background: #eef2ff; color: #4338ca; }
        .cf-slot-selected { background: #6366f1 !important; border-color: #6366f1 !important; color: #fff !important; }
        .cf-slot-booked { opacity: 0.38; cursor: not-allowed; text-decoration: line-through; }
        .cf-slot-loading {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          padding: 2rem;
          color: #94a3b8;
          font-size: 0.85rem;
        }
        .cf-spinner {
          width: 18px;
          height: 18px;
          border: 2px solid #e2e8f0;
          border-top-color: #6366f1;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        .cf-no-slots {
          text-align: center;
          padding: 2rem;
          color: #94a3b8;
          font-size: 0.85rem;
        }
        .cf-no-slots svg { margin-bottom: 0.5rem; }
        .cf-no-slots p { margin: 0; }

        /* Reason textarea */
        .cf-textarea {
          width: 100%;
          min-height: 90px;
          padding: 0.75rem;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          font-size: 0.875rem;
          color: #0f172a;
          resize: vertical;
          background: #f8fafc;
          transition: border-color 0.15s;
          box-sizing: border-box;
          font-family: inherit;
        }
        .cf-textarea:focus { outline: none; border-color: #6366f1; box-shadow: 0 0 0 3px rgba(99,102,241,0.1); background: #fff; }
        .cf-char-count { font-size: 0.72rem; color: #94a3b8; text-align: right; margin-top: 4px; }

        /* Confirm summary */
        .cf-summary {
          background: #fafafa;
          border-radius: 12px;
          padding: 1rem 1.25rem;
          display: flex;
          flex-direction: column;
          gap: 0.6rem;
          margin-bottom: 1.25rem;
        }
        .cf-summary-row {
          display: flex;
          justify-content: space-between;
          font-size: 0.875rem;
        }
        .cf-summary-label { color: #64748b; }
        .cf-summary-value { font-weight: 600; color: #0f172a; }

        /* Actions */
        .cf-actions { display: flex; gap: 0.75rem; align-items: center; }
        .cf-btn-back {
          padding: 0.6rem 1.25rem;
          background: #f1f5f9;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          font-size: 0.875rem;
          font-weight: 600;
          color: #475569;
          cursor: pointer;
          transition: background 0.15s;
        }
        .cf-btn-back:hover { background: #e2e8f0; }
        .cf-btn-next {
          padding: 0.65rem 1.5rem;
          background: #6366f1;
          color: #fff;
          border: none;
          border-radius: 10px;
          font-size: 0.875rem;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.15s, transform 0.1s;
          letter-spacing: 0.01em;
          display: flex;
          align-items: center;
          gap: 0.4rem;
        }
        .cf-btn-next:hover:not(:disabled) { background: #4f46e5; }
        .cf-btn-next:active:not(:disabled) { transform: scale(0.97); }
        .cf-btn-next:disabled { opacity: 0.5; cursor: not-allowed; }
        .cf-btn-confirm {
          padding: 0.65rem 1.5rem;
          background: #059669;
          color: #fff;
          border: none;
          border-radius: 10px;
          font-size: 0.875rem;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.15s;
          display: flex;
          align-items: center;
          gap: 0.4rem;
        }
        .cf-btn-confirm:hover:not(:disabled) { background: #047857; }
        .cf-btn-confirm:disabled { opacity: 0.5; cursor: not-allowed; }

        .cf-change-link {
          font-size: 0.78rem;
          color: #6366f1;
          cursor: pointer;
          text-decoration: underline;
          background: none;
          border: none;
          padding: 0;
          margin-left: auto;
        }
      `}</style>

      <div className="cf-book-page">
        <h1 className="cf-page-title">Book Appointment</h1>

        {/* Stepper */}
        <div className="cf-stepper">
          {(["doctor", "slot", "confirm"] as const).map((s, i) => {
            const labels = ["Choose Doctor", "Pick Slot", "Confirm"];
            const stepOrder = { doctor: 0, slot: 1, confirm: 2 };
            const currentIdx = stepOrder[step];
            const isActive = step === s;
            const isDone = currentIdx > i;
            return (
              <>
                <div
                  key={s}
                  className={`cf-step${isActive ? " active" : ""}${isDone ? " done" : ""}`}
                >
                  <div className="cf-step-num">
                    {isDone ? (
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                      >
                        <path d="M20 6L9 17l-5-5" />
                      </svg>
                    ) : (
                      i + 1
                    )}
                  </div>
                  <span>{labels[i]}</span>
                </div>
                {i < 2 && (
                  <div
                    key={`c-${i}`}
                    className={`cf-step-connector${currentIdx > i ? " done" : ""}`}
                  />
                )}
              </>
            );
          })}
        </div>

        {/* ── Step 1: Choose Doctor ───────────────────────────────────────── */}
        {step === "doctor" && (
          <div className="cf-panel">
            <p className="cf-panel-title">Select Doctor</p>
            {doctorsLoading ? (
              <div className="cf-slot-loading">
                <div className="cf-spinner" /> Loading doctors…
              </div>
            ) : (
              <>
                <select
                  className="cf-doctor-select"
                  value={selectedDoctor?.id ?? ""}
                  onChange={(e) => {
                    const d = doctors.find((doc) => doc.id === e.target.value) ?? null;
                    setSelectedDoctor(d);
                  }}
                >
                  <option value="">— Select a doctor —</option>
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      Dr. {d.name}
                      {d.specialty ? ` · ${d.specialty}` : ""}
                      {d.city ? ` · ${d.city}` : ""}
                    </option>
                  ))}
                </select>
                {selectedDoctor && (
                  <div style={{ marginTop: "1rem" }}>
                    <DoctorStrip doctor={selectedDoctor} />
                  </div>
                )}
              </>
            )}
            <div className="cf-actions" style={{ marginTop: "1.25rem" }}>
              <button
                className="cf-btn-next"
                disabled={!selectedDoctor}
                onClick={() => setStep("slot")}
              >
                Next
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* ── Step 2: Pick Slot ───────────────────────────────────────────── */}
        {step === "slot" && selectedDoctor && (
          <>
            <div className="cf-panel">
              <div style={{ display: "flex", alignItems: "center", marginBottom: "0.75rem" }}>
                <p className="cf-panel-title" style={{ margin: 0 }}>
                  Doctor
                </p>
                <button className="cf-change-link" onClick={() => setStep("doctor")}>
                  Change
                </button>
              </div>
              <DoctorStrip doctor={selectedDoctor} />
            </div>

            <div className="cf-panel">
              <p className="cf-panel-title">Select Date</p>
              <div className="cf-date-tabs">
                {dateRange.map((d) => (
                  <button
                    key={d.ymd}
                    className={`cf-date-tab${selectedDate === d.ymd ? " active" : ""}`}
                    onClick={() => setSelectedDate(d.ymd)}
                  >
                    <span className="cf-date-tab-label">{d.label}</span>
                    <span className="cf-date-tab-sub">{d.sub}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="cf-panel">
              <p className="cf-panel-title">Available Slots · {formatDisplayDate(selectedDate)}</p>
              {slotsLoading ? (
                <div className="cf-slot-loading">
                  <div className="cf-spinner" /> Loading slots…
                </div>
              ) : (
                <SlotGrid slots={slots} selected={selectedSlot} onSelect={setSelectedSlot} />
              )}
            </div>

            <div className="cf-panel">
              <p className="cf-panel-title">Reason for Visit</p>
              <textarea
                className="cf-textarea"
                placeholder="Briefly describe your symptoms or reason for visiting…"
                value={reason}
                maxLength={500}
                onChange={(e) => setReason(e.target.value)}
              />
              <p className="cf-char-count">{reason.length}/500</p>
            </div>

            <div className="cf-actions">
              <button className="cf-btn-back" onClick={() => setStep("doctor")}>
                Back
              </button>
              <button
                className="cf-btn-next"
                disabled={!canProceedToConfirm || !reason.trim()}
                onClick={() => setStep("confirm")}
              >
                Review Booking
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </>
        )}

        {/* ── Step 3: Confirm ─────────────────────────────────────────────── */}
        {step === "confirm" && selectedDoctor && (
          <>
            <div className="cf-panel">
              <p className="cf-panel-title">Booking Summary</p>
              <div className="cf-summary">
                <div className="cf-summary-row">
                  <span className="cf-summary-label">Doctor</span>
                  <span className="cf-summary-value">Dr. {selectedDoctor.name}</span>
                </div>
                <div className="cf-summary-row">
                  <span className="cf-summary-label">Specialty</span>
                  <span className="cf-summary-value">
                    {selectedDoctor.specialty ?? "General Medicine"}
                  </span>
                </div>
                <div className="cf-summary-row">
                  <span className="cf-summary-label">Date</span>
                  <span className="cf-summary-value">{formatDisplayDate(selectedDate)}</span>
                </div>
                <div className="cf-summary-row">
                  <span className="cf-summary-label">Time</span>
                  <span className="cf-summary-value">{selectedSlot}</span>
                </div>
                <div className="cf-summary-row">
                  <span className="cf-summary-label">Reason</span>
                  <span
                    className="cf-summary-value"
                    style={{ maxWidth: "55%", textAlign: "right" }}
                  >
                    {reason}
                  </span>
                </div>
                <div
                  className="cf-summary-row"
                  style={{
                    borderTop: "1px solid #e2e8f0",
                    paddingTop: "0.6rem",
                    marginTop: "0.2rem",
                  }}
                >
                  <span className="cf-summary-label">Consultation Fee</span>
                  <span className="cf-summary-value" style={{ color: "#6366f1" }}>
                    ₹{selectedDoctor.fee ?? 500}
                  </span>
                </div>
              </div>

              <div
                style={{
                  background: "#fffbeb",
                  border: "1px solid #fde68a",
                  borderRadius: "10px",
                  padding: "0.75rem 1rem",
                  fontSize: "0.8rem",
                  color: "#92400e",
                  display: "flex",
                  gap: "0.5rem",
                  alignItems: "flex-start",
                  marginBottom: "1.25rem",
                }}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  style={{ flexShrink: 0, marginTop: 1 }}
                >
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
                Appointment will be marked <strong>PENDING</strong> until the doctor confirms it.
                You'll be notified once confirmed.
              </div>

              <div className="cf-actions">
                <button className="cf-btn-back" onClick={() => setStep("slot")}>
                  Back
                </button>
                <button className="cf-btn-confirm" disabled={booking} onClick={handleBook}>
                  {booking ? (
                    <>
                      <div className="cf-spinner" style={{ borderTopColor: "#fff" }} />
                      Booking…
                    </>
                  ) : (
                    <>
                      <svg
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                      >
                        <path d="M20 6L9 17l-5-5" />
                      </svg>
                      Confirm Appointment
                    </>
                  )}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
