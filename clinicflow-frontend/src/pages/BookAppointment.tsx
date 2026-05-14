import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Search, Star, MapPin, Building2, Calendar as CalIcon } from "lucide-react";
import { appointmentService, type Doctor } from "@/services/appointmentService";
import { useAuth } from "@/context/AuthContext";
import { NeonButton } from "@/components/ui/NeonButton";
import { GlassModal } from "@/components/modals/GlassModal";
import { toast } from "sonner";

export function BookAppointmentPage() {
  const { user } = useAuth();
  const [specialty, setSpecialty] = useState("");
  const [city, setCity] = useState("");
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Doctor | null>(null);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [slots, setSlots] = useState<{ slot: string; available: boolean }[]>([]);
  const [slot, setSlot] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [confirmed, setConfirmed] = useState<{ doctor: string; date: string; slot: string } | null>(null);

  useEffect(() => {
    setLoading(true);
    appointmentService.listDoctors({ specialty, city }).then((d) => { setDoctors(d); setLoading(false); });
  }, [specialty, city]);

  useEffect(() => {
    if (!selected) return;
    setSlot(null);
    appointmentService.getSlots(selected.id, date).then(setSlots);
  }, [selected, date]);

  const book = async () => {
    if (!selected || !slot || !user) return;
    setConfirming(true);
    try {
      await appointmentService.book({
        doctorId: selected.id, doctorName: selected.name,
        patientId: user.id, patientName: user.name,
        date: new Date(date).toISOString(), slot,
      });
      setConfirmed({ doctor: selected.name, date, slot });
      setSelected(null);
    } catch (err) { toast.error((err as Error).message); }
    finally { setConfirming(false); }
  };

  const specialties = useMemo(() => Array.from(new Set(doctors.map(d => d.specialty))), [doctors]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Book an appointment</h1>
        <p className="text-sm text-muted-foreground mt-1">Find the right doctor and reserve a time slot.</p>
      </div>

      <div className="glass-card p-4 grid sm:grid-cols-2 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={specialty} onChange={(e) => setSpecialty(e.target.value)}
            placeholder="Specialty (e.g. Cardiology)"
            className="w-full rounded-xl bg-background/40 border border-border/60 pl-9 pr-3 py-2.5 text-sm outline-none focus:neon-border"
          />
        </div>
        <div className="relative">
          <MapPin className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={city} onChange={(e) => setCity(e.target.value)}
            placeholder="City"
            className="w-full rounded-xl bg-background/40 border border-border/60 pl-9 pr-3 py-2.5 text-sm outline-none focus:neon-border"
          />
        </div>
      </div>

      {specialties.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {specialties.slice(0, 6).map(s => (
            <button key={s} onClick={() => setSpecialty(specialty === s ? "" : s)}
              className={`px-3 py-1 rounded-full text-xs border transition-all ${specialty === s ? "bg-neon text-neon-foreground border-neon" : "border-border/60 text-muted-foreground hover:bg-white/5"}`}>
              {s}
            </button>
          ))}
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-44 rounded-2xl bg-white/5 animate-pulse" />)
          : doctors.map((d, i) => (
              <motion.div
                key={d.id}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="glass-card p-5 hover:neon-border transition-all"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-semibold">{d.name}</div>
                    <div className="text-xs text-neon mt-0.5">{d.specialty}</div>
                  </div>
                  <div className="flex items-center gap-1 text-xs">
                    <Star className="h-3.5 w-3.5 text-gold fill-gold" />
                    <span className="font-semibold">{d.rating}</span>
                  </div>
                </div>
                <div className="mt-3 space-y-1.5 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1.5"><Building2 className="h-3 w-3" /> {d.clinic}</div>
                  <div className="flex items-center gap-1.5"><MapPin className="h-3 w-3" /> {d.city}</div>
                  <div>{d.experience} yrs · ₹{d.fee}</div>
                </div>
                <NeonButton variant="neon" fullWidth className="mt-4" onClick={() => setSelected(d)}>
                  <CalIcon className="h-4 w-4" /> Book slot
                </NeonButton>
              </motion.div>
            ))}
        {!loading && doctors.length === 0 && (
          <div className="col-span-full text-center text-muted-foreground py-12">No doctors match your filters.</div>
        )}
      </div>

      {/* Booking modal */}
      <GlassModal open={!!selected} onClose={() => setSelected(null)} variant="neon" size="lg" title={selected ? `Book — ${selected.name}` : ""}>
        {selected && (
          <div className="space-y-4">
            <div>
              <label className="text-xs text-muted-foreground">Date</label>
              <input
                type="date" value={date} onChange={(e) => setDate(e.target.value)}
                min={new Date().toISOString().slice(0, 10)}
                className="mt-1 w-full rounded-xl bg-background/40 border border-border/60 px-3 py-2.5 text-sm outline-none focus:neon-border"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Available slots</label>
              <div className="mt-2 grid grid-cols-3 sm:grid-cols-4 gap-2">
                {slots.length === 0 ? Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-10 rounded-lg bg-white/5 animate-pulse" />)
                  : slots.map(s => (
                    <button
                      key={s.slot}
                      disabled={!s.available}
                      onClick={() => setSlot(s.slot)}
                      className={`px-2 py-2 rounded-lg text-xs transition-all ${
                        slot === s.slot ? "bg-neon text-neon-foreground neon-border"
                        : !s.available ? "opacity-30 line-through cursor-not-allowed"
                        : "glass-card hover:bg-white/10"
                      }`}
                    >{s.slot}</button>
                  ))}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <NeonButton variant="ghost" onClick={() => setSelected(null)}>Cancel</NeonButton>
              <NeonButton variant="neon" loading={confirming} disabled={!slot} onClick={book}>Confirm booking</NeonButton>
            </div>
          </div>
        )}
      </GlassModal>

      <GlassModal open={!!confirmed} onClose={() => setConfirmed(null)} variant="gold" size="sm">
        {confirmed && (
          <div className="text-center">
            <div className="grid h-14 w-14 mx-auto place-items-center rounded-full bg-gold/15 gold-border">
              <CalIcon className="h-7 w-7 text-gold" />
            </div>
            <h3 className="mt-3 text-xl font-bold gradient-text-gold">Appointment confirmed</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              {confirmed.doctor} · {new Date(confirmed.date).toLocaleDateString()} at {confirmed.slot}
            </p>
            <NeonButton variant="gold" className="mt-5" onClick={() => setConfirmed(null)}>Done</NeonButton>
          </div>
        )}
      </GlassModal>
    </div>
  );
}
