import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { userService, type PatientRecord } from "@/services/userService";
import { GlassModal } from "@/components/modals/GlassModal";
import { NeonButton } from "@/components/ui/NeonButton";
import { Upload, FileText, Calendar } from "lucide-react";
import { toast } from "sonner";

export function EMRPage() {
  const [list, setList] = useState<PatientRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<PatientRecord | null>(null);

  useEffect(() => { userService.listPatients().then((l) => { setList(l); setLoading(false); }); }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Electronic Medical Records</h1>
        <p className="text-sm text-muted-foreground mt-1">Patient histories, diagnoses, and reports.</p>
      </div>

      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="p-4 space-y-2">{[0,1,2,3].map(i => <div key={i} className="h-12 rounded-xl bg-white/5 animate-pulse" />)}</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-xs uppercase text-muted-foreground border-b border-border/60">
              <tr>
                <th className="text-left p-4">Patient</th>
                <th className="text-left p-4 hidden sm:table-cell">Age / Gender</th>
                <th className="text-left p-4 hidden md:table-cell">Last visit</th>
                <th className="text-left p-4">Diagnosis</th>
              </tr>
            </thead>
            <tbody>
              {list.map((p, i) => (
                <motion.tr
                  key={p.id}
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.04 }}
                  onClick={() => setSelected(p)}
                  className="border-b border-border/40 cursor-pointer hover:bg-white/5 transition-all"
                >
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="grid h-9 w-9 place-items-center rounded-lg bg-neon/15 text-neon font-semibold">{p.name.charAt(0)}</div>
                      <span className="font-medium">{p.name}</span>
                    </div>
                  </td>
                  <td className="p-4 text-muted-foreground hidden sm:table-cell">{p.age} / {p.gender}</td>
                  <td className="p-4 text-muted-foreground hidden md:table-cell">{p.lastVisit}</td>
                  <td className="p-4 text-gold">{p.diagnosis}</td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <GlassModal open={!!selected} onClose={() => setSelected(null)} variant="neon" size="lg" title={selected?.name}>
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 text-sm">
              <div className="glass-card p-3">
                <div className="text-xs text-muted-foreground">Age</div>
                <div className="font-semibold">{selected.age}</div>
              </div>
              <div className="glass-card p-3">
                <div className="text-xs text-muted-foreground">Gender</div>
                <div className="font-semibold">{selected.gender === "M" ? "Male" : "Female"}</div>
              </div>
              <div className="glass-card p-3">
                <div className="text-xs text-muted-foreground">Last visit</div>
                <div className="font-semibold">{selected.lastVisit}</div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold mb-2">Visit history</h4>
              <ul className="space-y-2">
                {selected.history.map((h, i) => (
                  <li key={i} className="glass-card p-3">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="flex items-center gap-1.5"><Calendar className="h-3 w-3" /> {h.date}</span>
                      <span>{h.doctor}</span>
                    </div>
                    <p className="mt-1 text-sm">{h.note}</p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="glass-card border-dashed p-6 text-center">
              <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Drag & drop reports or click to upload (mock)</p>
              <NeonButton
                variant="glass" className="mt-3"
                onClick={() => toast.success("Report uploaded (mock)")}
              ><Upload className="h-3.5 w-3.5" /> Upload report</NeonButton>
            </div>
          </div>
        )}
      </GlassModal>
    </div>
  );
}
