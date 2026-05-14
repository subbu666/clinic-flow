import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { userService, type Prescription, type PatientRecord } from "@/services/userService";
import { NeonButton } from "@/components/ui/NeonButton";
import { GlassModal } from "@/components/modals/GlassModal";
import { FileText, Plus, Trash2, Download, FileCheck } from "lucide-react";
import { toast } from "sonner";

interface MedRow { name: string; dose: string; frequency: string; duration: string; }

export function PatientsPage() {
  const { role, user } = useAuth();
  if (role === "DOCTOR") return <PrescriptionStudio />;
  return <PatientPrescriptionList patientName={user?.name ?? ""} />;
}

function PatientPrescriptionList({ patientName }: { patientName: string }) {
  const [list, setList] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { userService.listPrescriptions().then((l) => { setList(l); setLoading(false); }); }, [patientName]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">My prescriptions</h1>
        <p className="text-sm text-muted-foreground mt-1">All prescriptions issued by your doctors.</p>
      </div>
      {loading ? (
        <div className="space-y-3">{[0,1].map(i => <div key={i} className="h-32 rounded-2xl bg-white/5 animate-pulse" />)}</div>
      ) : list.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <FileText className="h-10 w-10 mx-auto text-muted-foreground mb-3 opacity-50" />
          <p className="text-sm text-muted-foreground">No prescriptions yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {list.map(p => (
            <div key={p.id} className="glass-card p-5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-semibold">{p.diagnosis}</div>
                  <div className="text-xs text-muted-foreground">For {p.patientName} · {new Date(p.createdAt).toLocaleDateString()}</div>
                </div>
                <NeonButton variant="ghost" onClick={() => downloadPrescription(p)}><Download className="h-4 w-4" /></NeonButton>
              </div>
              <ul className="mt-3 space-y-1 text-sm">
                {p.medicines.map((m, i) => (
                  <li key={i} className="flex items-center gap-2 text-muted-foreground">
                    <span className="h-1.5 w-1.5 rounded-full bg-neon" />
                    <span className="text-foreground">{m.name}</span> — {m.dose} · {m.frequency} · {m.duration}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PrescriptionStudio() {
  const [patientName, setPatientName] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [notes, setNotes] = useState("");
  const [meds, setMeds] = useState<MedRow[]>([{ name: "", dose: "", frequency: "", duration: "" }]);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState<Prescription | null>(null);
  const [patients, setPatients] = useState<PatientRecord[]>([]);

  useEffect(() => { userService.listPatients().then(setPatients); }, []);

  const updateMed = (i: number, patch: Partial<MedRow>) => {
    setMeds((arr) => arr.map((m, idx) => (idx === i ? { ...m, ...patch } : m)));
  };

  const submit = async () => {
    if (!patientName || !diagnosis) return toast.warning("Patient and diagnosis are required");
    if (meds.some(m => !m.name)) return toast.warning("Each medicine needs a name");
    setSaving(true);
    try {
      const p = await userService.createPrescription({ patientName, diagnosis, medicines: meds, notes });
      setSuccess(p);
      setPatientName(""); setDiagnosis(""); setNotes("");
      setMeds([{ name: "", dose: "", frequency: "", duration: "" }]);
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Prescription generator</h1>
        <p className="text-sm text-muted-foreground mt-1">Compose a prescription with live preview.</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Form */}
        <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} className="glass-card p-5 space-y-4">
          <div>
            <label className="text-xs text-muted-foreground">Patient</label>
            <select
              value={patientName} onChange={(e) => setPatientName(e.target.value)}
              className="mt-1 w-full rounded-xl bg-background/40 border border-border/60 px-3 py-2.5 text-sm outline-none focus:neon-border"
            >
              <option value="">Select patient…</option>
              {patients.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Diagnosis</label>
            <input value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)}
              placeholder="e.g. Acute pharyngitis"
              className="mt-1 w-full rounded-xl bg-background/40 border border-border/60 px-3 py-2.5 text-sm outline-none focus:neon-border" />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs text-muted-foreground">Medicines</label>
              <button onClick={() => setMeds(arr => [...arr, { name:"", dose:"", frequency:"", duration:"" }])}
                className="text-xs text-neon flex items-center gap-1 hover:underline">
                <Plus className="h-3 w-3" /> Add row
              </button>
            </div>
            {meds.map((m, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 items-center">
                <input value={m.name} onChange={(e) => updateMed(i, { name: e.target.value })} placeholder="Medicine"
                  className="col-span-4 rounded-lg bg-background/40 border border-border/60 px-2 py-1.5 text-xs outline-none focus:neon-border" />
                <input value={m.dose} onChange={(e) => updateMed(i, { dose: e.target.value })} placeholder="Dose"
                  className="col-span-3 rounded-lg bg-background/40 border border-border/60 px-2 py-1.5 text-xs outline-none focus:neon-border" />
                <input value={m.frequency} onChange={(e) => updateMed(i, { frequency: e.target.value })} placeholder="Freq"
                  className="col-span-2 rounded-lg bg-background/40 border border-border/60 px-2 py-1.5 text-xs outline-none focus:neon-border" />
                <input value={m.duration} onChange={(e) => updateMed(i, { duration: e.target.value })} placeholder="Days"
                  className="col-span-2 rounded-lg bg-background/40 border border-border/60 px-2 py-1.5 text-xs outline-none focus:neon-border" />
                <button onClick={() => setMeds(arr => arr.filter((_, idx) => idx !== i))}
                  className="col-span-1 grid place-items-center text-muted-foreground hover:text-destructive">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Notes</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3}
              className="mt-1 w-full rounded-xl bg-background/40 border border-border/60 px-3 py-2.5 text-sm outline-none focus:neon-border" />
          </div>
          <NeonButton variant="neon" loading={saving} onClick={submit} fullWidth>
            <FileCheck className="h-4 w-4" /> Save prescription
          </NeonButton>
        </motion.div>

        {/* Live preview */}
        <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} className="glass-card gold-border p-6 sm:p-8">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div>
              <div className="font-bold gradient-text-gold">ClinicFlow Rx</div>
              <div className="text-[10px] text-muted-foreground">Premium healthcare OS</div>
            </div>
            <div className="text-[10px] text-muted-foreground text-right">
              <div>{new Date().toLocaleDateString()}</div>
              <div>Rx #{Math.floor(Math.random() * 9000) + 1000}</div>
            </div>
          </div>
          <div className="mt-4 space-y-1 text-sm">
            <div><span className="text-muted-foreground text-xs">Patient:</span> {patientName || "—"}</div>
            <div><span className="text-muted-foreground text-xs">Diagnosis:</span> {diagnosis || "—"}</div>
          </div>
          <div className="mt-4">
            <div className="text-xs text-muted-foreground mb-1">℞</div>
            <ul className="space-y-2">
              {meds.filter(m => m.name).map((m, i) => (
                <li key={i} className="text-sm">
                  <span className="font-semibold">{i + 1}. {m.name}</span>
                  {(m.dose || m.frequency || m.duration) && (
                    <span className="text-muted-foreground"> — {[m.dose, m.frequency, m.duration].filter(Boolean).join(" · ")}</span>
                  )}
                </li>
              ))}
              {meds.every(m => !m.name) && <li className="text-sm text-muted-foreground italic">No medicines added yet.</li>}
            </ul>
          </div>
          {notes && (
            <div className="mt-4 text-xs text-muted-foreground">
              <div className="font-semibold text-foreground mb-1">Notes</div>
              {notes}
            </div>
          )}
        </motion.div>
      </div>

      <GlassModal open={!!success} onClose={() => setSuccess(null)} variant="gold" size="sm">
        {success && (
          <div className="text-center">
            <FileCheck className="h-12 w-12 mx-auto text-gold mb-3" />
            <h3 className="text-xl font-bold gradient-text-gold">Prescription saved</h3>
            <p className="mt-2 text-sm text-muted-foreground">For {success.patientName}</p>
            <div className="mt-5 flex gap-2 justify-center">
              <NeonButton variant="ghost" onClick={() => setSuccess(null)}>Close</NeonButton>
              <NeonButton variant="gold" onClick={() => downloadPrescription(success)}>
                <Download className="h-4 w-4" /> Download
              </NeonButton>
            </div>
          </div>
        )}
      </GlassModal>
    </div>
  );
}

function downloadPrescription(p: Prescription) {
  const text = `ClinicFlow Rx
Date: ${new Date(p.createdAt).toLocaleString()}
Patient: ${p.patientName}
Diagnosis: ${p.diagnosis}

Medicines:
${p.medicines.map((m, i) => `  ${i+1}. ${m.name} — ${m.dose} · ${m.frequency} · ${m.duration}`).join("\n")}

${p.notes ? "Notes:\n" + p.notes : ""}`;
  const blob = new Blob([text], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = `prescription-${p.id.slice(0,8)}.txt`;
  a.click(); URL.revokeObjectURL(url);
  toast.success("Downloaded");
}
