import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "@tanstack/react-router";
import { appointmentService, type Doctor } from "@/services/appointmentService";
import { toast } from "sonner";

// ── Static filter options (extend when backend adds these fields) ─────────────
const SPECIALTIES = [
  "All",
  "Cardiology",
  "Dermatology",
  "ENT",
  "General Medicine",
  "Neurology",
  "Oncology",
  "Orthopedics",
  "Pediatrics",
  "Psychiatry",
  "Radiology",
];

const CITIES = [
  "All",
  "Bengaluru",
  "Chennai",
  "Delhi",
  "Hyderabad",
  "Kolkata",
  "Mumbai",
  "Pune",
  "Visakhapatnam",
];

// ── Skeleton card ─────────────────────────────────────────────────────────────
function DoctorCardSkeleton() {
  return (
    <div className="cf-card cf-skeleton-card">
      <div className="cf-skeleton cf-skeleton-avatar" />
      <div className="cf-skeleton-body">
        <div className="cf-skeleton cf-skeleton-line cf-skeleton-title" />
        <div className="cf-skeleton cf-skeleton-line cf-skeleton-sub" />
        <div className="cf-skeleton cf-skeleton-line cf-skeleton-short" />
      </div>
    </div>
  );
}

// ── Doctor card ───────────────────────────────────────────────────────────────
function DoctorCard({ doctor, onBook }: { doctor: Doctor; onBook: (d: Doctor) => void }) {
  const initials = doctor.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const stars = Math.round(doctor.rating ?? 4);

  return (
    <div className="cf-card cf-doctor-card">
      <div className="cf-doctor-header">
        <div className="cf-avatar">{initials}</div>
        <div className="cf-doctor-meta">
          <h3 className="cf-doctor-name">Dr. {doctor.name}</h3>
          <span className="cf-badge cf-badge-specialty">
            {doctor.specialty ?? "General Medicine"}
          </span>
        </div>
      </div>

      <div className="cf-doctor-details">
        <div className="cf-detail-row">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          <span>{doctor.city ?? "N/A"}</span>
        </div>
        <div className="cf-detail-row">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path d="M16 2v4M8 2v4M3 10h18" />
          </svg>
          <span>{doctor.experience ?? "—"} yrs exp</span>
        </div>
        <div className="cf-detail-row">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <line x1="12" y1="1" x2="12" y2="23" />
            <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
          </svg>
          <span>₹{doctor.fee ?? "500"} / visit</span>
        </div>
      </div>

      <div className="cf-doctor-footer">
        <div className="cf-stars" aria-label={`${stars} out of 5 stars`}>
          {Array.from({ length: 5 }).map((_, i) => (
            <span key={i} className={i < stars ? "cf-star filled" : "cf-star"}>
              ★
            </span>
          ))}
          <span className="cf-rating-num">{(doctor.rating ?? 4.2).toFixed(1)}</span>
        </div>
        <button className="cf-btn-book" onClick={() => onBook(doctor)}>
          Book Slot
        </button>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export function DoctorsPage() {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [specialty, setSpecialty] = useState("All");
  const [city, setCity] = useState("All");

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const data = await appointmentService.listDoctors();
        setDoctors(data);
      } catch {
        toast.error("Failed to load doctors");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    return doctors.filter((d) => {
      const matchSearch =
        !search ||
        d.name.toLowerCase().includes(search.toLowerCase()) ||
        (d.specialty ?? "").toLowerCase().includes(search.toLowerCase());
      const matchSpecialty = specialty === "All" || d.specialty === specialty;
      const matchCity = city === "All" || d.city === city;
      return matchSearch && matchSpecialty && matchCity;
    });
  }, [doctors, search, specialty, city]);

  const handleBook = (doctor: Doctor) => {
    navigate({ to: "/book-appointment", search: { doctorId: doctor.id } });
  };

  return (
    <>
      <style>{`
        .cf-doctors-page { padding: 2rem 0; }
        .cf-page-header { margin-bottom: 2rem; }
        .cf-page-title {
          font-size: 1.75rem;
          font-weight: 700;
          color: #0f172a;
          letter-spacing: -0.03em;
          margin: 0 0 0.25rem;
        }
        .cf-page-sub { color: #64748b; font-size: 0.9rem; margin: 0; }

        .cf-search-bar {
          display: flex;
          gap: 0.75rem;
          flex-wrap: wrap;
          margin-bottom: 1.5rem;
          align-items: center;
        }
        .cf-search-wrap {
          position: relative;
          flex: 1;
          min-width: 200px;
        }
        .cf-search-icon {
          position: absolute;
          left: 0.75rem;
          top: 50%;
          transform: translateY(-50%);
          color: #94a3b8;
          pointer-events: none;
        }
        .cf-search-input {
          width: 100%;
          padding: 0.6rem 0.75rem 0.6rem 2.25rem;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          font-size: 0.9rem;
          background: #fff;
          color: #0f172a;
          transition: border-color 0.15s, box-shadow 0.15s;
          box-sizing: border-box;
        }
        .cf-search-input:focus {
          outline: none;
          border-color: #6366f1;
          box-shadow: 0 0 0 3px rgba(99,102,241,0.12);
        }
        .cf-filter-select {
          padding: 0.6rem 2rem 0.6rem 0.75rem;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          font-size: 0.875rem;
          background: #fff;
          color: #334155;
          appearance: none;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: right 0.6rem center;
          cursor: pointer;
          transition: border-color 0.15s;
        }
        .cf-filter-select:focus { outline: none; border-color: #6366f1; }

        .cf-results-meta {
          font-size: 0.8rem;
          color: #94a3b8;
          margin-bottom: 1rem;
        }

        .cf-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 1.25rem;
        }

        .cf-card {
          background: #fff;
          border: 1px solid #f1f5f9;
          border-radius: 16px;
          padding: 1.25rem;
          box-shadow: 0 1px 3px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.03);
          transition: transform 0.2s, box-shadow 0.2s;
        }
        .cf-doctor-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 20px rgba(99,102,241,0.12);
          border-color: #e0e7ff;
        }

        .cf-doctor-header {
          display: flex;
          align-items: center;
          gap: 0.875rem;
          margin-bottom: 1rem;
        }
        .cf-avatar {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          color: #fff;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 0.95rem;
          flex-shrink: 0;
          letter-spacing: 0.05em;
        }
        .cf-doctor-name {
          font-size: 0.975rem;
          font-weight: 700;
          color: #0f172a;
          margin: 0 0 0.3rem;
          line-height: 1.2;
        }
        .cf-badge {
          display: inline-block;
          padding: 0.2rem 0.55rem;
          border-radius: 6px;
          font-size: 0.72rem;
          font-weight: 600;
          letter-spacing: 0.02em;
        }
        .cf-badge-specialty {
          background: #ede9fe;
          color: #5b21b6;
        }

        .cf-doctor-details {
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
          margin-bottom: 1rem;
          padding: 0.75rem;
          background: #f8fafc;
          border-radius: 10px;
        }
        .cf-detail-row {
          display: flex;
          align-items: center;
          gap: 0.45rem;
          font-size: 0.82rem;
          color: #475569;
        }
        .cf-detail-row svg { color: #94a3b8; flex-shrink: 0; }

        .cf-doctor-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .cf-stars { display: flex; align-items: center; gap: 1px; }
        .cf-star { font-size: 0.85rem; color: #cbd5e1; }
        .cf-star.filled { color: #f59e0b; }
        .cf-rating-num {
          font-size: 0.78rem;
          color: #64748b;
          margin-left: 4px;
          font-weight: 600;
        }

        .cf-btn-book {
          padding: 0.45rem 1rem;
          background: #6366f1;
          color: #fff;
          border: none;
          border-radius: 8px;
          font-size: 0.82rem;
          font-weight: 600;
          cursor: pointer;
          transition: background 0.15s, transform 0.1s;
          letter-spacing: 0.01em;
        }
        .cf-btn-book:hover { background: #4f46e5; }
        .cf-btn-book:active { transform: scale(0.97); }

        /* Skeleton */
        .cf-skeleton-card { display: flex; gap: 0.875rem; align-items: flex-start; }
        .cf-skeleton { background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%); background-size: 400% 100%; animation: shimmer 1.4s ease infinite; border-radius: 8px; }
        @keyframes shimmer { 0% { background-position: 100% 0; } 100% { background-position: -100% 0; } }
        .cf-skeleton-avatar { width: 48px; height: 48px; border-radius: 50%; flex-shrink: 0; }
        .cf-skeleton-body { flex: 1; display: flex; flex-direction: column; gap: 0.5rem; padding-top: 4px; }
        .cf-skeleton-line { height: 12px; }
        .cf-skeleton-title { width: 70%; }
        .cf-skeleton-sub { width: 50%; }
        .cf-skeleton-short { width: 35%; }

        /* Empty state */
        .cf-empty {
          grid-column: 1 / -1;
          text-align: center;
          padding: 4rem 2rem;
          color: #94a3b8;
        }
        .cf-empty svg { margin-bottom: 1rem; opacity: 0.4; }
        .cf-empty p { font-size: 0.9rem; margin: 0; }
      `}</style>

      <div className="cf-doctors-page">
        <div className="cf-page-header">
          <h1 className="cf-page-title">Find a Doctor</h1>
          <p className="cf-page-sub">Browse specialists and book your appointment</p>
        </div>

        <div className="cf-search-bar">
          <div className="cf-search-wrap">
            <svg
              className="cf-search-icon"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
            <input
              className="cf-search-input"
              placeholder="Search by name or specialty…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="cf-filter-select"
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
          >
            {SPECIALTIES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select
            className="cf-filter-select"
            value={city}
            onChange={(e) => setCity(e.target.value)}
          >
            {CITIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>

        {!loading && (
          <p className="cf-results-meta">
            {filtered.length} doctor{filtered.length !== 1 ? "s" : ""} found
          </p>
        )}

        <div className="cf-grid">
          {loading ? (
            Array.from({ length: 6 }).map((_, i) => <DoctorCardSkeleton key={i} />)
          ) : filtered.length > 0 ? (
            filtered.map((d) => <DoctorCard key={d.id} doctor={d} onBook={handleBook} />)
          ) : (
            <div className="cf-empty">
              <svg
                width="48"
                height="48"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>
              <p>No doctors match your search. Try adjusting filters.</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
