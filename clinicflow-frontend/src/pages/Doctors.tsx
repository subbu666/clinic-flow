import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import {
  appointmentService,
  type Appointment,
  type AppointmentStatus,
  type Doctor,
} from "@/services/appointmentService";
import { NeonButton } from "@/components/ui/NeonButton";
import { Star, Building2, MapPin, Check, X, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

const FILTERS = ["Today", "Upcoming", "Completed", "No-show"] as const;
type Filter = (typeof FILTERS)[number];

export function DoctorsPage() {
  const { user, role } = useAuth();
  if (role === "DOCTOR") return <DoctorAppointments />;
  return <PatientDoctorList />;
}

function PatientDoctorList() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    appointmentService.listDoctors().then((d) => {
      setDoctors(d);
      setLoading(false);
    });
  }, []);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Doctors</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Browse our network of verified specialists.
        </p>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-44 rounded-2xl bg-white/5 animate-pulse" />
            ))
          : doctors.map((d) => (
              <motion.div
                key={d.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card p-5"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-semibold">{d.name}</div>
                    <div className="text-xs text-neon">{d.specialty}</div>
                  </div>
                  <div className="flex items-center gap-1 text-xs">
                    <Star className="h-3.5 w-3.5 text-gold fill-gold" />
                    {d.rating}
                  </div>
                </div>
                <div className="mt-3 text-xs text-muted-foreground space-y-1">
                  <div className="flex items-center gap-1.5">
                    <Building2 className="h-3 w-3" /> {d.clinic}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3 w-3" /> {d.city}
                  </div>
                  <div>
                    {d.experience} yrs experience · ₹{d.fee}
                  </div>
                </div>
              </motion.div>
            ))}
      </div>
    </div>
  );
}

function DoctorAppointments() {
  const { user } = useAuth();
  const [appts, setAppts] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("Today");

  useEffect(() => {
    if (!user) return;
    appointmentService.listAllAppointments().then((a) => {
      setAppts(a);
      setLoading(false);
    });
  }, [user]);

  const update = async (id: string, status: AppointmentStatus) => {
    await appointmentService.updateStatus(id, status);
    setAppts((cur) => cur.map((a) => (a.id === id ? { ...a, status } : a)));
    toast.success(`Marked as ${status.replace("_", " ").toLowerCase()}`);
  };

  const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();
  const filtered = appts.filter((a) => {
    if (filter === "Today") return isToday(a.date);
    if (filter === "Upcoming") return new Date(a.date) > new Date() && a.status !== "REJECTED";
    if (filter === "Completed") return a.status === "COMPLETED";
    if (filter === "No-show") return a.status === "NO_SHOW";
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Appointments</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage incoming appointments and patient flow.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
              filter === f
                ? "bg-neon text-neon-foreground neon-border"
                : "glass-card text-muted-foreground hover:text-foreground"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="glass-card p-2 sm:p-4">
        {loading ? (
          <div className="space-y-2 p-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-16 rounded-xl bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground text-sm">
            No appointments in this view.
          </div>
        ) : (
          <ul className="divide-y divide-border/60">
            {filtered.map((a) => (
              <li
                key={a.id}
                className="p-3 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4"
              >
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-neon/15 text-neon font-semibold">
                  {a.patientName.charAt(0)}
                </div>
                <div className="flex-1">
                  <div className="font-medium">{a.patientName}</div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(a.date).toLocaleDateString()} · {a.slot} {a.reason && `· ${a.reason}`}
                  </div>
                </div>
                <Badge status={a.status} />
                {(a.status === "PENDING" || a.status === "CONFIRMED") && (
                  <div className="flex gap-2">
                    {a.status === "PENDING" && (
                      <>
                        <NeonButton variant="neon" onClick={() => update(a.id, "CONFIRMED")}>
                          <Check className="h-3.5 w-3.5" /> Accept
                        </NeonButton>
                        <NeonButton variant="ghost" onClick={() => update(a.id, "REJECTED")}>
                          <X className="h-3.5 w-3.5" /> Reject
                        </NeonButton>
                      </>
                    )}
                    {a.status === "CONFIRMED" && (
                      <>
                        <NeonButton variant="gold" onClick={() => update(a.id, "COMPLETED")}>
                          <Check className="h-3.5 w-3.5" /> Complete
                        </NeonButton>
                        <NeonButton variant="ghost" onClick={() => update(a.id, "NO_SHOW")}>
                          <AlertTriangle className="h-3.5 w-3.5" /> No-show
                        </NeonButton>
                      </>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Badge({ status }: { status: AppointmentStatus }) {
  const map: Record<AppointmentStatus, string> = {
    PENDING: "bg-warning/20 text-warning",
    CONFIRMED: "bg-info/20 text-info",
    COMPLETED: "bg-success/20 text-success",
    NO_SHOW: "bg-destructive/20 text-destructive",
    REJECTED: "bg-muted text-muted-foreground",
  };
  return (
    <span className={`text-[10px] uppercase font-semibold px-2 py-1 rounded-md ${map[status]}`}>
      {status.replace("_", " ")}
    </span>
  );
}
