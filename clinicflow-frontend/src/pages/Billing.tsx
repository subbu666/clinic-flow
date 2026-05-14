import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { userService, type Bill, type PatientRecord } from "@/services/userService";
import { NeonButton } from "@/components/ui/NeonButton";
import { GlassModal } from "@/components/modals/GlassModal";
import { Plus, Trash2, Receipt, ShieldCheck, Download } from "lucide-react";
import { toast } from "sonner";

interface Item { label: string; amount: number; }

export function BillingPage() {
  const { role, user } = useAuth();
  if (role === "DOCTOR") return <BillingStudio />;
  return <PatientBills patientName={user?.name ?? ""} />;
}

function PatientBills({ patientName }: { patientName: string }) {
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { userService.listBills().then((b) => { setBills(b); setLoading(false); }); }, [patientName]);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">My bills</h1>
        <p className="text-sm text-muted-foreground mt-1">Invoices and receipts from your visits.</p>
      </div>
      {loading ? <div className="space-y-3">{[0,1].map(i => <div key={i} className="h-32 rounded-2xl bg-white/5 animate-pulse" />)}</div>
        : bills.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <Receipt className="h-10 w-10 mx-auto text-muted-foreground mb-3 opacity-50" />
            <p className="text-sm text-muted-foreground">No bills yet.</p>
          </div>
        ) : bills.map(b => <BillCard key={b.id} bill={b} />)
      }
    </div>
  );
}

function BillCard({ bill }: { bill: Bill }) {
  return (
    <div className="glass-card p-5">
      <div className="flex items-center justify-between">
        <div>
          <div className="font-semibold">{bill.patientName}</div>
          <div className="text-xs text-muted-foreground">{new Date(bill.createdAt).toLocaleDateString()} · Bill #{bill.id.slice(0,6)}</div>
        </div>
        <div className="text-2xl font-bold gradient-text-gold">₹{bill.total.toLocaleString()}</div>
      </div>
      <ul className="mt-3 text-sm divide-y divide-border/40">
        {bill.items.map((it, i) => (
          <li key={i} className="flex justify-between py-1.5">
            <span>{it.label}</span><span className="text-muted-foreground">₹{it.amount}</span>
          </li>
        ))}
      </ul>
      {bill.insurance && <div className="mt-2 text-xs text-success">Insurance covered {bill.insuranceCoverage}%</div>}
    </div>
  );
}

function BillingStudio() {
  const [patientName, setPatientName] = useState("");
  const [items, setItems] = useState<Item[]>([{ label: "Consultation", amount: 800 }]);
  const [insurance, setInsurance] = useState(false);
  const [coverage, setCoverage] = useState(60);
  const [patients, setPatients] = useState<PatientRecord[]>([]);
  const [generated, setGenerated] = useState<Bill | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { userService.listPatients().then(setPatients); }, []);

  const subtotal = items.reduce((s, i) => s + (Number(i.amount) || 0), 0);
  const total = insurance ? subtotal - (subtotal * coverage) / 100 : subtotal;

  const submit = async () => {
    if (!patientName) return toast.warning("Select a patient");
    if (items.some(i => !i.label)) return toast.warning("Each line needs a label");
    setSaving(true);
    try {
      const bill = await userService.createBill({ patientName, items, insurance, insuranceCoverage: coverage });
      setGenerated(bill);
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Billing</h1>
        <p className="text-sm text-muted-foreground mt-1">Generate bills with insurance support and receipt preview.</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} className="glass-card p-5 space-y-4">
          <div>
            <label className="text-xs text-muted-foreground">Patient</label>
            <select value={patientName} onChange={(e) => setPatientName(e.target.value)}
              className="mt-1 w-full rounded-xl bg-background/40 border border-border/60 px-3 py-2.5 text-sm outline-none focus:neon-border">
              <option value="">Select patient…</option>
              {patients.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
            </select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs text-muted-foreground">Line items</label>
              <button onClick={() => setItems(a => [...a, { label: "", amount: 0 }])}
                className="text-xs text-neon flex items-center gap-1 hover:underline">
                <Plus className="h-3 w-3" /> Add item
              </button>
            </div>
            {items.map((it, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 items-center">
                <input value={it.label} onChange={(e) => setItems(a => a.map((x, idx) => idx === i ? { ...x, label: e.target.value } : x))}
                  placeholder="Description"
                  className="col-span-7 rounded-lg bg-background/40 border border-border/60 px-2 py-1.5 text-xs outline-none focus:neon-border" />
                <input type="number" value={it.amount}
                  onChange={(e) => setItems(a => a.map((x, idx) => idx === i ? { ...x, amount: Number(e.target.value) } : x))}
                  placeholder="Amount"
                  className="col-span-4 rounded-lg bg-background/40 border border-border/60 px-2 py-1.5 text-xs outline-none focus:neon-border" />
                <button onClick={() => setItems(a => a.filter((_, idx) => idx !== i))}
                  className="col-span-1 text-muted-foreground hover:text-destructive">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="glass-card p-3 flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={insurance} onChange={(e) => setInsurance(e.target.checked)} className="accent-[oklch(0.78_0.13_85)]" />
              <ShieldCheck className="h-4 w-4 text-gold" /> Apply insurance
            </label>
            {insurance && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                Coverage:
                <input type="number" min={0} max={100} value={coverage} onChange={(e) => setCoverage(Number(e.target.value))}
                  className="w-16 rounded-md bg-background/40 border border-border/60 px-2 py-1 text-foreground" />
                %
              </div>
            )}
          </div>

          <NeonButton variant="gold" loading={saving} onClick={submit} fullWidth>
            <Receipt className="h-4 w-4" /> Generate bill
          </NeonButton>
        </motion.div>

        <motion.div initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} className="glass-card gold-border p-6">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div>
              <div className="font-bold gradient-text-gold">ClinicFlow Receipt</div>
              <div className="text-[10px] text-muted-foreground">Preview</div>
            </div>
            <div className="text-[10px] text-muted-foreground text-right">{new Date().toLocaleDateString()}</div>
          </div>
          <div className="mt-3 text-sm">
            <div><span className="text-muted-foreground text-xs">Patient:</span> {patientName || "—"}</div>
          </div>
          <ul className="mt-4 divide-y divide-border/40">
            {items.map((it, i) => (
              <li key={i} className="flex justify-between py-2 text-sm">
                <span>{it.label || <span className="italic text-muted-foreground">item</span>}</span>
                <span className="text-muted-foreground">₹{it.amount}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 border-t border-border/60 pt-3 space-y-1 text-sm">
            <div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span>₹{subtotal}</span></div>
            {insurance && <div className="flex justify-between text-success"><span>Insurance ({coverage}%)</span><span>−₹{(subtotal * coverage / 100).toFixed(0)}</span></div>}
            <div className="flex justify-between font-bold text-lg pt-2"><span>Total</span><span className="gradient-text-gold">₹{total.toFixed(0)}</span></div>
          </div>
        </motion.div>
      </div>

      <GlassModal open={!!generated} onClose={() => setGenerated(null)} variant="gold" size="sm">
        {generated && (
          <div className="text-center">
            <Receipt className="h-12 w-12 mx-auto text-gold mb-3" />
            <h3 className="text-xl font-bold gradient-text-gold">Bill generated</h3>
            <p className="mt-2 text-sm text-muted-foreground">Total: ₹{generated.total.toFixed(0)}</p>
            <NeonButton variant="gold" className="mt-5" onClick={() => { toast.success("Receipt downloaded (mock)"); setGenerated(null); }}>
              <Download className="h-4 w-4" /> Download receipt
            </NeonButton>
          </div>
        )}
      </GlassModal>
    </div>
  );
}
