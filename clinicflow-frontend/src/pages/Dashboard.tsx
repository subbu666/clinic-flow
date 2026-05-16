import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  appointmentService,
  type Appointment,
  type AppointmentStatus,
} from "@/services/appointmentService";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function isToday(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

function isTodayOrFuture(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return d >= now;
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────

const STATUS_META: Record<
  AppointmentStatus,
  { label: string; color: string; bg: string; dot: string }
> = {
  PENDING: { label: "Pending", color: "#92400e", bg: "#fffbeb", dot: "#f59e0b" },
  CONFIRMED: { label: "Confirmed", color: "#065f46", bg: "#ecfdf5", dot: "#10b981" },
  COMPLETED: { label: "Completed", color: "#1e40af", bg: "#eff6ff", dot: "#3b82f6" },
  NO_SHOW: { label: "No-show", color: "#7f1d1d", bg: "#fef2f2", dot: "#ef4444" },
  REJECTED: { label: "Cancelled", color: "#374151", bg: "#f9fafb", dot: "#9ca3af" },
};

function StatusBadge({ status }: { status: AppointmentStatus }) {
  const m = STATUS_META[status] ?? STATUS_META.PENDING;
  return (
    <span className="db-badge" style={{ color: m.color, background: m.bg }}>
      <span className="db-badge-dot" style={{ background: m.dot }} />
      {m.label}
    </span>
  );
}

// Doctor action menu
const DOCTOR_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  PENDING: ["CONFIRMED", "REJECTED"],
  CONFIRMED: ["COMPLETED", "NO_SHOW", "REJECTED"],
  COMPLETED: [],
  NO_SHOW: [],
  REJECTED: [],
};

const TRANSITION_LABELS: Record<AppointmentStatus, string> = {
  CONFIRMED: "✓ Confirm",
  COMPLETED: "✓ Mark Complete",
  NO_SHOW: "✗ Mark No-show",
  REJECTED: "✗ Cancel",
  PENDING: "← Reset to Pending",
};

function ActionMenu({
  appt,
  onUpdate,
}: {
  appt: Appointment;
  onUpdate: (id: string, status: AppointmentStatus) => void;
}) {
  const [open, setOpen] = useState(false);
  const transitions = DOCTOR_TRANSITIONS[appt.status] ?? [];

  if (!transitions.length) return <span className="db-no-action">—</span>;

  return (
    <div className="db-action-wrap">
      <button className="db-action-btn" onClick={() => setOpen((o) => !o)} aria-label="Actions">
        <span className="db-action-dots">•••</span>
      </button>
      {open && (
        <div className="db-dropdown">
          {transitions.map((s) => (
            <button
              key={s}
              className={`db-dropdown-item${s === "NO_SHOW" || s === "REJECTED" ? " db-item-danger" : " db-item-safe"}`}
              onClick={() => {
                onUpdate(appt.id, s);
                setOpen(false);
              }}
            >
              {TRANSITION_LABELS[s]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// Stat card
function StatCard({
  label,
  value,
  icon,
  accent,
  sub,
  delay,
}: {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  accent: string;
  sub?: string;
  delay: number;
}) {
  return (
    <div className="db-stat-card" style={{ animationDelay: `${delay}ms` }}>
      <div className="db-stat-icon" style={{ background: accent + "18", color: accent }}>
        {icon}
      </div>
      <div className="db-stat-body">
        <p className="db-stat-label">{label}</p>
        <p className="db-stat-value">{value}</p>
        {sub && <p className="db-stat-sub">{sub}</p>}
      </div>
    </div>
  );
}

// Today timeline row (upcoming appointments)
function TimelineRow({ appt }: { appt: Appointment }) {
  return (
    <div className="db-timeline-row">
      <div className="db-timeline-time">
        <span>{appt.slot}</span>
      </div>
      <div className="db-timeline-line">
        <div className="db-timeline-dot" style={{ background: STATUS_META[appt.status]?.dot }} />
        <div className="db-timeline-track" />
      </div>
      <div className="db-timeline-content">
        <p className="db-tl-name">{appt.patientName}</p>
        <p className="db-tl-reason">{appt.reason ?? "No reason provided"}</p>
      </div>
      <StatusBadge status={appt.status} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Dashboard
// ─────────────────────────────────────────────────────────────────────────────

type FilterTab = "ALL" | "TODAY" | AppointmentStatus;

export function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isDoctor = user?.role === "DOCTOR";

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterTab>("ALL");
  const [search, setSearch] = useState("");

  // Fetch appointments based on role
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const data = isDoctor
          ? await appointmentService.listAllAppointments()
          : await appointmentService.listMyAppointments();
        setAppointments(data);
      } catch {
        toast.error("Failed to load appointments");
      } finally {
        setLoading(false);
      }
    })();
  }, [isDoctor]);

  // ── Derived stats ───────────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const todayAppts = appointments.filter((a) => isToday(a.date));
    const noShows = appointments.filter((a) => a.status === "NO_SHOW");
    const pending = appointments.filter((a) => a.status === "PENDING");
    const confirmed = appointments.filter((a) => a.status === "CONFIRMED");
    const completed = appointments.filter((a) => a.status === "COMPLETED");
    const noShowRate =
      appointments.length > 0 ? Math.round((noShows.length / appointments.length) * 100) : 0;
    const todayUpcoming = todayAppts
      .filter((a) => isTodayOrFuture(a.date) && a.status !== "REJECTED" && a.status !== "NO_SHOW")
      .sort((a, b) => a.slot.localeCompare(b.slot));

    return { todayAppts, noShows, pending, confirmed, completed, noShowRate, todayUpcoming };
  }, [appointments]);

  // ── Filtered table rows ─────────────────────────────────────────────────────
  const displayed = useMemo(() => {
    let rows = [...appointments];

    if (filter === "TODAY") {
      rows = rows.filter((a) => isToday(a.date));
    } else if (filter !== "ALL") {
      rows = rows.filter((a) => a.status === filter);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      rows = rows.filter(
        (a) =>
          a.patientName.toLowerCase().includes(q) ||
          a.doctorName.toLowerCase().includes(q) ||
          a.slot.toLowerCase().includes(q) ||
          (a.reason ?? "").toLowerCase().includes(q),
      );
    }

    return rows;
  }, [appointments, filter, search]);

  // ── Status update handler ───────────────────────────────────────────────────
  const handleStatusUpdate = async (id: string, status: AppointmentStatus) => {
    setUpdatingId(id);
    try {
      await appointmentService.updateStatus(id, status);
      setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
      toast.success(`Appointment marked as ${STATUS_META[status]?.label ?? status}`);
    } catch {
      toast.error("Failed to update appointment status");
    } finally {
      setUpdatingId(null);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────────

  const filterTabs: { key: FilterTab; label: string }[] = isDoctor
    ? [
        { key: "ALL", label: "All" },
        { key: "TODAY", label: "Today" },
        { key: "PENDING", label: "Pending" },
        { key: "CONFIRMED", label: "Confirmed" },
        { key: "COMPLETED", label: "Completed" },
        { key: "NO_SHOW", label: "No-show" },
        { key: "REJECTED", label: "Cancelled" },
      ]
    : [
        { key: "ALL", label: "All" },
        { key: "PENDING", label: "Pending" },
        { key: "CONFIRMED", label: "Confirmed" },
        { key: "COMPLETED", label: "Completed" },
        { key: "REJECTED", label: "Cancelled" },
      ];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:wght@400;500;600&display=swap');

        .db-page {
          font-family: 'DM Sans', sans-serif;
          padding: 2rem 0 4rem;
          max-width: 1100px;
        }

        /* ── Header ─────────────────────────────────────── */
        .db-header {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          margin-bottom: 2rem;
          flex-wrap: wrap;
          gap: 1rem;
        }
        .db-greeting {
          font-family: 'DM Serif Display', serif;
          font-size: 2rem;
          color: #0c1a2e;
          margin: 0 0 0.2rem;
          line-height: 1.15;
        }
        .db-date-line {
          font-size: 0.85rem;
          color: #94a3b8;
          margin: 0;
          font-weight: 500;
        }
        .db-book-btn {
          padding: 0.6rem 1.4rem;
          background: #0c1a2e;
          color: #fff;
          border: none;
          border-radius: 10px;
          font-family: 'DM Sans', sans-serif;
          font-size: 0.85rem;
          font-weight: 600;
          cursor: pointer;
          transition: background 0.15s, transform 0.1s;
          display: flex;
          align-items: center;
          gap: 0.4rem;
          white-space: nowrap;
        }
        .db-book-btn:hover { background: #1e3a5f; }
        .db-book-btn:active { transform: scale(0.97); }

        /* ── Stat cards ──────────────────────────────────── */
        .db-stats {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
          gap: 1rem;
          margin-bottom: 2rem;
        }
        .db-stat-card {
          background: #fff;
          border: 1px solid #f1f5f9;
          border-radius: 14px;
          padding: 1.1rem 1.25rem;
          display: flex;
          align-items: center;
          gap: 1rem;
          box-shadow: 0 1px 3px rgba(0,0,0,0.04);
          animation: db-rise 0.4s ease both;
        }
        @keyframes db-rise {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .db-stat-icon {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .db-stat-label {
          font-size: 0.73rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.07em;
          color: #94a3b8;
          margin: 0 0 0.15rem;
        }
        .db-stat-value {
          font-size: 1.6rem;
          font-family: 'DM Serif Display', serif;
          color: #0c1a2e;
          margin: 0;
          line-height: 1.1;
        }
        .db-stat-sub {
          font-size: 0.72rem;
          color: #94a3b8;
          margin: 0.1rem 0 0;
        }

        /* ── Two-column layout ───────────────────────────── */
        .db-body {
          display: grid;
          grid-template-columns: 1fr 300px;
          gap: 1.5rem;
          align-items: start;
        }
        @media (max-width: 800px) {
          .db-body { grid-template-columns: 1fr; }
        }

        /* ── Main table panel ────────────────────────────── */
        .db-panel {
          background: #fff;
          border: 1px solid #f1f5f9;
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 1px 3px rgba(0,0,0,0.04);
        }
        .db-panel-header {
          padding: 1rem 1.25rem 0;
          border-bottom: 1px solid #f8fafc;
        }
        .db-panel-title {
          font-size: 0.85rem;
          font-weight: 700;
          color: #0c1a2e;
          margin: 0 0 0.75rem;
          text-transform: uppercase;
          letter-spacing: 0.06em;
        }

        /* Filter tabs */
        .db-filters {
          display: flex;
          gap: 0.25rem;
          overflow-x: auto;
          padding-bottom: 0;
          scrollbar-width: none;
          margin-bottom: -1px;
        }
        .db-filters::-webkit-scrollbar { display: none; }
        .db-filter-tab {
          padding: 0.45rem 0.85rem;
          border: none;
          border-bottom: 2px solid transparent;
          background: none;
          font-size: 0.78rem;
          font-weight: 600;
          color: #94a3b8;
          cursor: pointer;
          white-space: nowrap;
          font-family: 'DM Sans', sans-serif;
          transition: color 0.15s, border-color 0.15s;
        }
        .db-filter-tab:hover { color: #475569; }
        .db-filter-tab.active {
          color: #0c1a2e;
          border-bottom-color: #0c1a2e;
        }

        /* Search */
        .db-search-wrap {
          padding: 0.75rem 1.25rem;
          border-bottom: 1px solid #f8fafc;
          position: relative;
        }
        .db-search-icon {
          position: absolute;
          left: 2rem;
          top: 50%;
          transform: translateY(-50%);
          color: #cbd5e1;
          pointer-events: none;
        }
        .db-search {
          width: 100%;
          padding: 0.5rem 0.75rem 0.5rem 2.2rem;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          font-size: 0.82rem;
          color: #0c1a2e;
          background: #f8fafc;
          box-sizing: border-box;
          font-family: 'DM Sans', sans-serif;
          transition: border-color 0.15s;
        }
        .db-search:focus { outline: none; border-color: #0c1a2e; }

        /* Table */
        .db-table-wrap { overflow-x: auto; }
        table.db-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 0.82rem;
        }
        .db-table th {
          padding: 0.65rem 1.25rem;
          text-align: left;
          font-size: 0.7rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.07em;
          color: #94a3b8;
          background: #fafafa;
          border-bottom: 1px solid #f1f5f9;
          white-space: nowrap;
        }
        .db-table td {
          padding: 0.875rem 1.25rem;
          border-bottom: 1px solid #f8fafc;
          color: #334155;
          vertical-align: middle;
        }
        .db-table tr:last-child td { border-bottom: none; }
        .db-table tr:hover td { background: #fafafa; }

        .db-patient-name { font-weight: 600; color: #0c1a2e; }
        .db-reason-cell {
          max-width: 180px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          color: #64748b;
        }
        .db-slot-cell { font-variant-numeric: tabular-nums; font-weight: 500; }

        /* Updating row overlay */
        .db-table tr.db-updating td { opacity: 0.45; pointer-events: none; }

        /* Badge */
        .db-badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 0.22rem 0.6rem;
          border-radius: 20px;
          font-size: 0.7rem;
          font-weight: 700;
          white-space: nowrap;
          letter-spacing: 0.02em;
        }
        .db-badge-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          flex-shrink: 0;
        }

        /* Action menu */
        .db-action-wrap { position: relative; }
        .db-action-btn {
          background: none;
          border: 1px solid #e2e8f0;
          border-radius: 6px;
          width: 30px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          font-size: 0.7rem;
          color: #94a3b8;
          transition: background 0.1s, border-color 0.1s;
        }
        .db-action-btn:hover { background: #f1f5f9; border-color: #cbd5e1; color: #334155; }
        .db-action-dots { letter-spacing: 1px; }
        .db-dropdown {
          position: absolute;
          right: 0;
          top: calc(100% + 4px);
          background: #fff;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          box-shadow: 0 8px 24px rgba(0,0,0,0.1);
          z-index: 50;
          overflow: hidden;
          min-width: 160px;
        }
        .db-dropdown-item {
          display: block;
          width: 100%;
          padding: 0.55rem 0.875rem;
          text-align: left;
          border: none;
          background: none;
          font-size: 0.78rem;
          font-weight: 600;
          cursor: pointer;
          font-family: 'DM Sans', sans-serif;
          transition: background 0.1s;
        }
        .db-item-safe { color: #065f46; }
        .db-item-safe:hover { background: #ecfdf5; }
        .db-item-danger { color: #991b1b; }
        .db-item-danger:hover { background: #fef2f2; }
        .db-no-action { color: #e2e8f0; font-size: 1rem; }

        /* Empty state */
        .db-empty {
          text-align: center;
          padding: 3rem 2rem;
          color: #94a3b8;
          font-size: 0.85rem;
        }
        .db-empty svg { margin-bottom: 0.75rem; opacity: 0.3; }

        /* Loading skeleton */
        .db-skel-row td { padding: 0.875rem 1.25rem; }
        .db-skel {
          display: inline-block;
          height: 10px;
          border-radius: 5px;
          background: linear-gradient(90deg, #f1f5f9 25%, #e8edf2 50%, #f1f5f9 75%);
          background-size: 400% 100%;
          animation: db-shimmer 1.4s ease infinite;
        }
        @keyframes db-shimmer { 0%{background-position:100% 0} 100%{background-position:-100% 0} }

        /* ── Sidebar panels ───────────────────────────────── */
        .db-sidebar { display: flex; flex-direction: column; gap: 1.25rem; }

        .db-side-panel {
          background: #fff;
          border: 1px solid #f1f5f9;
          border-radius: 14px;
          padding: 1.1rem 1.25rem;
          box-shadow: 0 1px 3px rgba(0,0,0,0.04);
        }
        .db-side-title {
          font-size: 0.72rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.07em;
          color: #94a3b8;
          margin: 0 0 0.875rem;
        }

        /* No-show tracker */
        .db-noshow-rate {
          display: flex;
          align-items: center;
          gap: 1rem;
          margin-bottom: 1rem;
        }
        .db-rate-ring {
          width: 64px;
          height: 64px;
          flex-shrink: 0;
        }
        .db-rate-num {
          font-family: 'DM Serif Display', serif;
          font-size: 1.5rem;
          color: #0c1a2e;
          margin: 0;
        }
        .db-rate-sub { font-size: 0.72rem; color: #94a3b8; margin: 0.1rem 0 0; }

        .db-noshow-list { display: flex; flex-direction: column; gap: 0.5rem; }
        .db-noshow-item {
          display: flex;
          align-items: center;
          gap: 0.6rem;
          font-size: 0.78rem;
        }
        .db-noshow-avatar {
          width: 30px;
          height: 30px;
          border-radius: 50%;
          background: #fef2f2;
          color: #991b1b;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.65rem;
          font-weight: 700;
          flex-shrink: 0;
        }
        .db-noshow-name { font-weight: 600; color: #0c1a2e; font-size: 0.78rem; }
        .db-noshow-date { color: #94a3b8; font-size: 0.7rem; }

        /* Today timeline */
        .db-timeline { display: flex; flex-direction: column; }
        .db-timeline-row {
          display: flex;
          align-items: flex-start;
          gap: 0.75rem;
          padding: 0.5rem 0;
        }
        .db-timeline-time {
          width: 60px;
          flex-shrink: 0;
          font-size: 0.7rem;
          font-weight: 600;
          color: #64748b;
          padding-top: 2px;
          font-variant-numeric: tabular-nums;
        }
        .db-timeline-line {
          display: flex;
          flex-direction: column;
          align-items: center;
          flex-shrink: 0;
        }
        .db-timeline-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          flex-shrink: 0;
          margin-top: 3px;
        }
        .db-timeline-track {
          width: 1px;
          flex: 1;
          min-height: 20px;
          background: #f1f5f9;
          margin-top: 3px;
        }
        .db-timeline-content { flex: 1; min-width: 0; }
        .db-tl-name { font-weight: 600; color: #0c1a2e; font-size: 0.78rem; margin: 0 0 2px; }
        .db-tl-reason {
          font-size: 0.7rem;
          color: #94a3b8;
          margin: 0;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        /* Patient upcoming card */
        .db-upcoming-card {
          border: 1px solid #f1f5f9;
          border-radius: 12px;
          padding: 0.875rem 1rem;
          margin-bottom: 0.6rem;
          background: #fff;
          transition: border-color 0.15s;
        }
        .db-upcoming-card:hover { border-color: #e0e7ff; }
        .db-upcoming-doctor { font-weight: 600; color: #0c1a2e; font-size: 0.875rem; }
        .db-upcoming-detail { font-size: 0.75rem; color: #64748b; margin-top: 3px; }
      `}</style>

      <div className="db-page">
        {/* ── Header ───────────────────────────────────────────────────────── */}
        <div className="db-header">
          <div>
            <h1 className="db-greeting">
              {isDoctor
                ? `Dr. ${user?.name?.split(" ")[0] ?? "Doctor"}`
                : `Hello, ${user?.name?.split(" ")[0] ?? "there"}`}
            </h1>
            <p className="db-date-line">
              {new Date().toLocaleDateString("en-IN", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>
          {!isDoctor && (
            <button className="db-book-btn" onClick={() => navigate({ to: "/book-appointment" })}>
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
              Book Appointment
            </button>
          )}
        </div>

        {/* ── Stat cards ───────────────────────────────────────────────────── */}
        <div className="db-stats">
          {isDoctor ? (
            <>
              <StatCard
                label="Today's Appointments"
                value={loading ? "—" : stats.todayAppts.length}
                accent="#6366f1"
                delay={0}
                icon={
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect x="3" y="4" width="18" height="18" rx="2" />
                    <path d="M16 2v4M8 2v4M3 10h18" />
                  </svg>
                }
              />
              <StatCard
                label="Pending Review"
                value={loading ? "—" : stats.pending.length}
                accent="#f59e0b"
                delay={80}
                icon={
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 6v6l4 2" />
                  </svg>
                }
                sub={stats.pending.length > 0 ? "Action required" : "All clear"}
              />
              <StatCard
                label="Confirmed"
                value={loading ? "—" : stats.confirmed.length}
                accent="#10b981"
                delay={160}
                icon={
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                }
              />
              <StatCard
                label="No-show Rate"
                value={loading ? "—" : `${stats.noShowRate}%`}
                accent="#ef4444"
                delay={240}
                sub={`${stats.noShows.length} missed`}
                icon={
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="15" y1="9" x2="9" y2="15" />
                    <line x1="9" y1="9" x2="15" y2="15" />
                  </svg>
                }
              />
              <StatCard
                label="Completed"
                value={loading ? "—" : stats.completed.length}
                accent="#3b82f6"
                delay={320}
                icon={
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <polyline points="9 11 12 14 22 4" />
                    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                  </svg>
                }
              />
            </>
          ) : (
            <>
              <StatCard
                label="Total Booked"
                value={loading ? "—" : appointments.length}
                accent="#6366f1"
                delay={0}
                icon={
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect x="3" y="4" width="18" height="18" rx="2" />
                    <path d="M16 2v4M8 2v4M3 10h18" />
                  </svg>
                }
              />
              <StatCard
                label="Upcoming"
                value={
                  loading
                    ? "—"
                    : appointments.filter((a) => isTodayOrFuture(a.date) && a.status !== "REJECTED")
                        .length
                }
                accent="#10b981"
                delay={80}
                icon={
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 6v6l4 2" />
                  </svg>
                }
              />
              <StatCard
                label="Completed"
                value={loading ? "—" : stats.completed.length}
                accent="#3b82f6"
                delay={160}
                icon={
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <polyline points="9 11 12 14 22 4" />
                    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                  </svg>
                }
              />
              <StatCard
                label="Cancelled"
                value={loading ? "—" : appointments.filter((a) => a.status === "REJECTED").length}
                accent="#f59e0b"
                delay={240}
                icon={
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="15" y1="9" x2="9" y2="15" />
                    <line x1="9" y1="9" x2="15" y2="15" />
                  </svg>
                }
              />
            </>
          )}
        </div>

        {/* ── Body: table + sidebar ─────────────────────────────────────────── */}
        <div className="db-body">
          {/* Main appointment table */}
          <div className="db-panel">
            <div className="db-panel-header">
              <p className="db-panel-title">
                {isDoctor ? "Appointment Management" : "My Appointments"}
              </p>
              <div className="db-filters">
                {filterTabs.map((t) => (
                  <button
                    key={t.key}
                    className={`db-filter-tab${filter === t.key ? " active" : ""}`}
                    onClick={() => setFilter(t.key)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="db-search-wrap">
              <svg
                className="db-search-icon"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>
              <input
                className="db-search"
                placeholder="Search patient, doctor, slot…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="db-table-wrap">
              <table className="db-table">
                <thead>
                  <tr>
                    <th>{isDoctor ? "Patient" : "Doctor"}</th>
                    <th>Date</th>
                    <th>Slot</th>
                    <th>Reason</th>
                    <th>Status</th>
                    {isDoctor && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i} className="db-skel-row">
                        <td>
                          <span className="db-skel" style={{ width: "110px" }} />
                        </td>
                        <td>
                          <span className="db-skel" style={{ width: "80px" }} />
                        </td>
                        <td>
                          <span className="db-skel" style={{ width: "65px" }} />
                        </td>
                        <td>
                          <span className="db-skel" style={{ width: "120px" }} />
                        </td>
                        <td>
                          <span className="db-skel" style={{ width: "70px" }} />
                        </td>
                        {isDoctor && (
                          <td>
                            <span className="db-skel" style={{ width: "30px" }} />
                          </td>
                        )}
                      </tr>
                    ))
                  ) : displayed.length === 0 ? (
                    <tr>
                      <td colSpan={isDoctor ? 6 : 5}>
                        <div className="db-empty">
                          <svg
                            width="36"
                            height="36"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                          >
                            <rect x="3" y="4" width="18" height="18" rx="2" />
                            <path d="M16 2v4M8 2v4M3 10h18" />
                          </svg>
                          <p>No appointments found</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    displayed.map((appt) => (
                      <tr key={appt.id} className={updatingId === appt.id ? "db-updating" : ""}>
                        <td>
                          <span className="db-patient-name">
                            {isDoctor ? appt.patientName : `Dr. ${appt.doctorName}`}
                          </span>
                        </td>
                        <td>{formatDate(appt.date)}</td>
                        <td className="db-slot-cell">{appt.slot}</td>
                        <td>
                          <span className="db-reason-cell" title={appt.reason}>
                            {appt.reason ?? "—"}
                          </span>
                        </td>
                        <td>
                          <StatusBadge status={appt.status} />
                        </td>
                        {isDoctor && (
                          <td>
                            <ActionMenu appt={appt} onUpdate={handleStatusUpdate} />
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* ── Sidebar ─────────────────────────────────────────────────── */}
          <div className="db-sidebar">
            {/* Today's schedule */}
            {isDoctor && (
              <div className="db-side-panel">
                <p className="db-side-title">Today's Schedule</p>
                {loading ? (
                  <div style={{ color: "#cbd5e1", fontSize: "0.8rem" }}>Loading…</div>
                ) : stats.todayUpcoming.length === 0 ? (
                  <p style={{ fontSize: "0.8rem", color: "#94a3b8", margin: 0 }}>
                    No appointments today.
                  </p>
                ) : (
                  <div className="db-timeline">
                    {stats.todayUpcoming.slice(0, 6).map((appt) => (
                      <TimelineRow key={appt.id} appt={appt} />
                    ))}
                    {stats.todayUpcoming.length > 6 && (
                      <p style={{ fontSize: "0.72rem", color: "#94a3b8", margin: "0.5rem 0 0" }}>
                        +{stats.todayUpcoming.length - 6} more
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* No-show tracker (doctor only) */}
            {isDoctor && (
              <div className="db-side-panel">
                <p className="db-side-title">No-show Tracker</p>

                {/* SVG ring */}
                <div className="db-noshow-rate">
                  <svg className="db-rate-ring" viewBox="0 0 64 64">
                    <circle cx="32" cy="32" r="26" fill="none" stroke="#f1f5f9" strokeWidth="7" />
                    <circle
                      cx="32"
                      cy="32"
                      r="26"
                      fill="none"
                      stroke={
                        stats.noShowRate > 20
                          ? "#ef4444"
                          : stats.noShowRate > 10
                            ? "#f59e0b"
                            : "#10b981"
                      }
                      strokeWidth="7"
                      strokeLinecap="round"
                      strokeDasharray={`${(stats.noShowRate / 100) * 163.4} 163.4`}
                      strokeDashoffset="40.85"
                      transform="rotate(-90 32 32)"
                    />
                    <text
                      x="32"
                      y="37"
                      textAnchor="middle"
                      fontSize="13"
                      fontWeight="700"
                      fill="#0c1a2e"
                    >
                      {stats.noShowRate}%
                    </text>
                  </svg>
                  <div>
                    <p className="db-rate-num">{stats.noShows.length}</p>
                    <p className="db-rate-sub">no-shows total</p>
                    <p className="db-rate-sub" style={{ marginTop: "2px" }}>
                      {stats.noShowRate <= 10
                        ? "✓ Good rate"
                        : stats.noShowRate <= 20
                          ? "⚠ Above average"
                          : "✗ High — take action"}
                    </p>
                  </div>
                </div>

                {stats.noShows.length > 0 && (
                  <div className="db-noshow-list">
                    {stats.noShows.slice(0, 5).map((appt) => {
                      const initials = appt.patientName
                        .split(" ")
                        .map((w) => w[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase();
                      return (
                        <div key={appt.id} className="db-noshow-item">
                          <div className="db-noshow-avatar">{initials}</div>
                          <div>
                            <p className="db-noshow-name">{appt.patientName}</p>
                            <p className="db-noshow-date">
                              {formatDate(appt.date)} · {appt.slot}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                    {stats.noShows.length > 5 && (
                      <p style={{ fontSize: "0.72rem", color: "#94a3b8", margin: "0.25rem 0 0" }}>
                        +{stats.noShows.length - 5} more
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Patient: upcoming appointments sidebar */}
            {!isDoctor && (
              <div className="db-side-panel">
                <p className="db-side-title">Upcoming</p>
                {loading ? (
                  <div style={{ color: "#cbd5e1", fontSize: "0.8rem" }}>Loading…</div>
                ) : (
                  (() => {
                    const upcoming = appointments
                      .filter(
                        (a) =>
                          isTodayOrFuture(a.date) &&
                          (a.status === "PENDING" || a.status === "CONFIRMED"),
                      )
                      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                      .slice(0, 4);
                    return upcoming.length === 0 ? (
                      <p style={{ fontSize: "0.8rem", color: "#94a3b8", margin: 0 }}>
                        No upcoming appointments.
                      </p>
                    ) : (
                      upcoming.map((a) => (
                        <div key={a.id} className="db-upcoming-card">
                          <p className="db-upcoming-doctor">Dr. {a.doctorName}</p>
                          <p className="db-upcoming-detail">
                            {formatDate(a.date)} · {a.slot}
                          </p>
                          <div style={{ marginTop: "6px" }}>
                            <StatusBadge status={a.status} />
                          </div>
                        </div>
                      ))
                    );
                  })()
                )}
              </div>
            )}
          </div>
          {/* /sidebar */}
        </div>
        {/* /body */}
      </div>
    </>
  );
}
