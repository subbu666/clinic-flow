import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { Link } from "@tanstack/react-router";
import { appointmentService, type Appointment } from "@/services/appointmentService";
import { userService } from "@/services/userService";
import {
  Calendar, Users, FileText, Receipt, TrendingUp, Activity, Stethoscope, Clock, AlertCircle
} from "lucide-react";
import { NeonButton } from "@/components/ui/NeonButton";

function StatCard({ icon: Icon, label, value, accent = "neon", delay = 0 }: { icon: React.ElementType; label: string; value: string | number; accent?: "neon" | "gold"; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3 }}
      className={`glass-card p-5 ${accent === "neon" ? "hover:neon-border" : "hover:gold-border"} transition-all`}
    >
      <div className="flex items-center justify-between">
        <div className={`grid h-10 w-10 place-items-center rounded-xl ${accent === "neon" ? "bg-neon/15 text-neon" : "bg-gold/15 text-gold"}`}>
          <Icon className="h-5 w-5" />
        </div>
        <TrendingUp className="h-4 w-4 text-success" />
      </div>
      <div className="mt-4 text-3xl font-bold">{value}</div>
      <div className="mt-1 text-xs text-muted-foreground">{label}</div>
    </motion.div>
  );
}

export function DashboardPage() {
  const { user, role } = useAuth();
  const [appts, setAppts] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        if (role === "DOCTOR") {
          const list = await appointmentService.listForDoctor(user.name);
          setAppts(list);
        } else {
          const list = await appointmentService.listForUser(user.id, "PATIENT");
          setAppts(list);
        }
      } finally { setLoading(false); }
    })();
  }, [user, role]);

  const isDoctor = role === "DOCTOR";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">
            Welcome, <span className="gradient-text-neon">{user?.name?.split(" ")[0]}</span>
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isDoctor ? "Here's your clinical overview for today" : "Here's a snapshot of your health journey"}
          </p>
        </div>
        {!isDoctor && (
          <Link to="/book-appointment">
            <NeonButton variant="neon"><Calendar className="h-4 w-4" /> Book appointment</NeonButton>
          </Link>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {isDoctor ? (
          <>
            <StatCard icon={Calendar} label="Today's appointments" value={appts.filter(a => isToday(a.date)).length} accent="neon" delay={0} />
            <StatCard icon={Clock} label="Pending requests" value={appts.filter(a => a.status === "PENDING").length} accent="gold" delay={0.05} />
            <StatCard icon={AlertCircle} label="No-shows this week" value={appts.filter(a => a.status === "NO_SHOW").length} accent="neon" delay={0.1} />
            <StatCard icon={Users} label="Total patients" value={4} accent="gold" delay={0.15} />
          </>
        ) : (
          <>
            <StatCard icon={Calendar} label="Upcoming visits" value={appts.filter(a => new Date(a.date) >= new Date()).length} accent="neon" delay={0} />
            <StatCard icon={FileText} label="Prescriptions" value="2" accent="gold" delay={0.05} />
            <StatCard icon={Receipt} label="Pending bills" value="1" accent="neon" delay={0.1} />
            <StatCard icon={Activity} label="Health score" value="92" accent="gold" delay={0.15} />
          </>
        )}
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
          className="lg:col-span-2 glass-card p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">{isDoctor ? "Recent appointments" : "Your appointments"}</h3>
            <Link to={isDoctor ? "/doctors" : "/book-appointment"} className="text-xs text-neon hover:underline">
              {isDoctor ? "Manage all →" : "Book new →"}
            </Link>
          </div>
          {loading ? (
            <SkeletonList />
          ) : appts.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="No appointments yet"
              cta={!isDoctor ? <Link to="/book-appointment"><NeonButton variant="neon">Book one now</NeonButton></Link> : null}
            />
          ) : (
            <ul className="space-y-2">
              {appts.slice(0, 5).map((a) => (
                <li key={a.id} className="flex items-center justify-between rounded-xl border border-border/60 p-3 hover:bg-white/5 transition-all">
                  <div className="flex items-center gap-3">
                    <div className="grid h-9 w-9 place-items-center rounded-lg bg-neon/15 text-neon">
                      {isDoctor ? <Users className="h-4 w-4" /> : <Stethoscope className="h-4 w-4" />}
                    </div>
                    <div>
                      <div className="text-sm font-medium">{isDoctor ? a.patientName : a.doctorName}</div>
                      <div className="text-xs text-muted-foreground">{new Date(a.date).toLocaleDateString()} · {a.slot}</div>
                    </div>
                  </div>
                  <StatusBadge status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
          className="glass-card gold-border p-5"
        >
          <h3 className="font-semibold gradient-text-gold">Quick actions</h3>
          <div className="mt-4 space-y-2">
            {isDoctor ? (
              <>
                <QuickLink to="/patients" icon={FileText} label="Write prescription" />
                <QuickLink to="/emr" icon={Users} label="Open EMR" />
                <QuickLink to="/billing" icon={Receipt} label="Generate bill" />
              </>
            ) : (
              <>
                <QuickLink to="/book-appointment" icon={Calendar} label="Book appointment" />
                <QuickLink to="/patients" icon={FileText} label="View prescriptions" />
                <QuickLink to="/billing" icon={Receipt} label="View bills" />
              </>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function isToday(iso: string) {
  const d = new Date(iso);
  const t = new Date();
  return d.toDateString() === t.toDateString();
}

function StatusBadge({ status }: { status: Appointment["status"] }) {
  const map: Record<Appointment["status"], string> = {
    PENDING: "bg-warning/20 text-warning",
    CONFIRMED: "bg-info/20 text-info",
    COMPLETED: "bg-success/20 text-success",
    NO_SHOW: "bg-destructive/20 text-destructive",
    REJECTED: "bg-muted text-muted-foreground",
  };
  return <span className={`text-[10px] uppercase font-semibold px-2 py-1 rounded-md ${map[status]}`}>{status.replace("_", " ")}</span>;
}

function QuickLink({ to, icon: Icon, label }: { to: string; icon: React.ElementType; label: string }) {
  return (
    <Link to={to} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-white/5 transition-all">
      <Icon className="h-4 w-4 text-gold" /> {label}
    </Link>
  );
}

function SkeletonList() {
  return (
    <div className="space-y-2">
      {[0,1,2].map(i => <div key={i} className="h-14 rounded-xl bg-white/5 animate-pulse" />)}
    </div>
  );
}

function EmptyState({ icon: Icon, title, cta }: { icon: React.ElementType; title: string; cta?: React.ReactNode }) {
  return (
    <div className="py-10 text-center">
      <Icon className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-50" />
      <p className="text-sm text-muted-foreground">{title}</p>
      {cta && <div className="mt-4">{cta}</div>}
    </div>
  );
}
