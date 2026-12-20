"use client";

import { useState } from "react";
import { BillReceipt } from "@/components/Invoice";
import { Button, Card, Input, PageHeader, Select, Textarea } from "@/components/ui";
import { actions, useSession, useStore } from "@/lib/store";
import { inr } from "@/lib/format";
import { GSTIN_PATTERN, type Bill, type BillTemplate, type PaymentMode } from "@/lib/types";

const TABS = [
  { key: "general", label: "GST & Branches" },
  { key: "bill", label: "Bill Design" },
] as const;

export default function SettingsPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("general");
  return (
    <>
      <PageHeader
        title="Settings"
        subtitle="GST, branch contact details and how your printed bill looks."
        action={
          <div className="flex rounded-xl border border-line p-1">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`rounded-lg px-4 py-1.5 text-sm transition ${tab === t.key ? "btn-primary font-semibold" : "text-muted hover:text-ink"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        }
      />
      {tab === "general" ? <General /> : <BillDesign />}
    </>
  );
}

function Saved({ show }: { show: boolean }) {
  return show ? <span className="text-sm text-gold-light">✓ Saved</span> : null;
}

function General() {
  const { settings } = useStore();
  const { branchId, branches } = useSession();
  const [rate, setRate] = useState(String(settings.gstRate));
  const [rateMsg, setRateMsg] = useState<"saved" | string>("");

  const [pick, setPick] = useState(branchId ?? branches[0]?.id ?? "");
  const branch = branches.find((b) => b.id === pick);

  async function saveRate(e: React.FormEvent) {
    e.preventDefault();
    const n = Number(rate);
    if (rate.trim() === "" || !Number.isFinite(n) || n < 0 || n > 100) return setRateMsg("Enter a percentage from 0 to 100");
    setRateMsg((await actions.saveSettings({ ...settings, gstRate: n })) ?? "saved");
  }

  const sample = 1000;
  const preview = Number(rate) >= 0 && Number(rate) <= 100 ? Number(rate) : 0;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <div className="space-y-6">
      <Card>
        <h2 className="mb-4 font-medium text-gold-light">GST percentage</h2>
        <form onSubmit={saveRate} className="space-y-4">
          <Input
            label="GST (%)"
            type="number"
            min="0"
            max="100"
            step="any"
            value={rate}
            onChange={(e) => {
              setRate(e.target.value);
              setRateMsg("");
            }}
            error={rateMsg && rateMsg !== "saved" ? rateMsg : undefined}
          />
          <p className="text-sm text-muted">
            Example: {inr(sample)} + {preview}% GST = <span className="font-semibold text-gold-light">{inr(sample + (sample * preview) / 100)}</span>
          </p>
          <p className="text-xs text-muted">Applies to new bills. Bills already generated keep their old rate.</p>
          <div className="flex items-center gap-3">
            <Button type="submit">Save GST</Button>
            <Saved show={rateMsg === "saved"} />
          </div>
        </form>
      </Card>

      <DefaultPayment />
      </div>

      <Card>
        <h2 className="mb-4 font-medium text-gold-light">Branch address, phone &amp; GSTIN</h2>
        <div className="space-y-4">
          <Select label="Branch" value={pick} onChange={(e) => setPick(e.target.value)}>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
          {/* key: reload the fields when another branch is picked */}
          {branch && <BranchContact key={branch.id} id={branch.id} />}
        </div>
      </Card>
    </div>
  );
}

function DefaultPayment() {
  const { settings } = useStore();
  const [mode, setMode] = useState<PaymentMode>(settings.defaultPaymentMode);
  const [saved, setSaved] = useState(false);

  return (
    <Card>
      <h2 className="mb-4 font-medium text-gold-light">Default payment mode</h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const err = await actions.saveSettings({ ...settings, defaultPaymentMode: mode });
          if (err) alert(err);
          setSaved(!err);
        }}
        className="space-y-4"
      >
        <Select
          label="Payment mode"
          value={mode}
          onChange={(e) => {
            setMode(e.target.value as PaymentMode);
            setSaved(false);
          }}
        >
          <option>Cash</option>
          <option>UPI</option>
          <option>Card</option>
        </Select>
        <p className="text-xs text-muted">Pre-selected on every new bill. It can still be changed while billing.</p>
        <div className="flex items-center gap-3">
          <Button type="submit">Save payment mode</Button>
          <Saved show={saved} />
        </div>
      </form>
    </Card>
  );
}

function BranchContact({ id }: { id: string }) {
  const { branches } = useStore();
  const branch = branches.find((b) => b.id === id)!;
  const [address, setAddress] = useState(branch.address);
  const [phone, setPhone] = useState(branch.phone);
  const [gstin, setGstin] = useState(branch.gstin ?? "");
  const [msg, setMsg] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (phone && !/^\d{10,12}$/.test(phone)) return setMsg("Enter a 10 to 12 digit phone number");
    if (gstin && !GSTIN_PATTERN.test(gstin)) return setMsg("Enter a valid 15 character GSTIN");
    setMsg((await actions.updateBranch({ ...branch, address: address.trim(), phone, gstin })) ?? "saved");
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <Textarea
        label="Address"
        value={address}
        onChange={(e) => {
          setAddress(e.target.value);
          setMsg("");
        }}
      />
      <Input
        label="Phone number"
        inputMode="numeric"
        maxLength={12}
        value={phone}
        onChange={(e) => {
          setPhone(e.target.value.replace(/\D/g, ""));
          setMsg("");
        }}
      />
      <Input
        label="GST number (GSTIN)"
        maxLength={15}
        value={gstin}
        onChange={(e) => {
          setGstin(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""));
          setMsg("");
        }}
        error={msg && msg !== "saved" ? msg : undefined}
      />
      <div className="flex items-center gap-3">
        <Button type="submit">Save branch</Button>
        <Saved show={msg === "saved"} />
      </div>
    </form>
  );
}

const TOGGLES: { key: keyof BillTemplate; label: string }[] = [
  { key: "showLogo", label: "Crown logo" },
  { key: "showBranchAddress", label: "Branch address" },
  { key: "showPhone", label: "Branch phone" },
  { key: "showCustomerAddress", label: "Customer address" },
  { key: "showAttendedBy", label: "Attended by" },
  { key: "showPaymentMode", label: "Payment mode" },
];

function BillDesign() {
  const { settings, services } = useStore();
  const { user, branchId, branches } = useSession();
  const [draft, setDraft] = useState<BillTemplate>(settings.template);
  const [saved, setSaved] = useState(false);
  const [pick, setPick] = useState(branchId ?? branches[0]?.id ?? "");
  const [now] = useState(() => new Date().toISOString());
  const branch = branches.find((b) => b.id === pick);

  const update = <K extends keyof BillTemplate>(key: K, value: BillTemplate[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setSaved(false);
  };

  // sample bill so the preview has something to show
  const items = services.slice(0, 3).map((s) => ({ serviceId: s.id, name: s.name, price: s.price }));
  const subtotal = items.reduce((a, b) => a + b.price, 0);
  const gst = Math.round(subtotal * settings.gstRate) / 100;
  const sample: Bill = {
    id: "preview",
    invoiceNo: `${branch?.code ?? "INV"}-0001`,
    branchId: pick,
    date: now,
    customer: { name: "Sample Customer", mobile: "9876543210", whatsapp: "9876543210", address: "21 Park Street" },
    items,
    subtotal,
    gst,
    total: subtotal + gst,
    gstRate: settings.gstRate,
    paymentMode: "UPI",
    attendedBy: user ? { id: user.id, name: user.name, role: user.role } : undefined,
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <Card className="no-print">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const err = await actions.saveSettings({ ...settings, template: draft });
            if (err) alert(err);
            setSaved(!err);
          }}
          className="space-y-4"
        >
          <h2 className="font-medium text-gold-light">Bill details</h2>
          <Input label="Salon name" value={draft.salonName} required onChange={(e) => update("salonName", e.target.value)} />
          <Input label="Tagline" value={draft.tagline} onChange={(e) => update("tagline", e.target.value)} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Bill title" value={draft.title} onChange={(e) => update("title", e.target.value)} />
            {/* follows the branch picked above the preview */}
            {branch?.gstin ? (
              <Input label={`GSTIN (${branch.name})`} value={branch.gstin} readOnly title="Change it under GST & Branches" />
            ) : (
              <Input label="GSTIN (if branch has none)" value={draft.gstin} maxLength={15} onChange={(e) => update("gstin", e.target.value.toUpperCase())} />
            )}
            <Select label="Paper size" value={draft.paperSize} onChange={(e) => update("paperSize", e.target.value as BillTemplate["paperSize"])}>
              <option value="A4">A4 invoice</option>
              <option value="80mm">80mm thermal</option>
              <option value="58mm">58mm thermal</option>
            </Select>
            <Select label="Text size" value={draft.fontSize} onChange={(e) => update("fontSize", e.target.value as BillTemplate["fontSize"])}>
              <option value="small">Small</option>
              <option value="medium">Medium</option>
              <option value="large">Large</option>
            </Select>
          </div>
          <Textarea label="Notes / footer message" value={draft.footer} onChange={(e) => update("footer", e.target.value)} />
          <div>
            <span className="mb-2 block text-xs font-medium uppercase tracking-wider text-muted">Show on bill</span>
            <div className="grid gap-2 sm:grid-cols-2">
              {TOGGLES.map((t) => (
                <label key={t.key} className="flex cursor-pointer items-center gap-2 text-sm">
                  <input type="checkbox" className="h-4 w-4 accent-gold" checked={!!draft[t.key]} onChange={(e) => update(t.key, e.target.checked as never)} />
                  {t.label}
                </label>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
            <Button type="submit">Save design</Button>
            <Button type="button" variant="ghost" onClick={() => window.print()}>
              Test print
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setDraft(settings.template);
                setSaved(false);
              }}
            >
              Undo changes
            </Button>
            <Saved show={saved} />
          </div>
        </form>
      </Card>

      <Card className="lg:sticky lg:top-20">
        <div className="no-print mb-4 flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-medium text-gold-light">Live preview</h2>
          <Select compact className="w-52" value={pick} onChange={(e) => setPick(e.target.value)}>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="max-h-[70vh] overflow-auto rounded-xl bg-surface-2 p-4">
          <BillReceipt bill={sample} branch={branch} template={draft} />
        </div>
      </Card>
    </div>
  );
}
