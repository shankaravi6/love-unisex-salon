"use client";

import { useRef, useState } from "react";
import { Card, PageHeader, Input, Select, Textarea, Button } from "@/components/ui";
import { BillSuccess } from "@/components/Invoice";
import { actions, useSession, useStore } from "@/lib/store";
import { inr, splitGst } from "@/lib/format";
import type { Bill, PaymentMode } from "@/lib/types";

const EMPTY = { name: "", mobile: "", address: "" };

// phones show one section at a time; from md up all three are on screen together
const STEPS = ["Customer", "Services", "Summary"];
const isPhone = () => window.matchMedia("(width < 48rem)").matches;

export default function BillingPage() {
  const { services, settings } = useStore();
  const { user, isAdmin, branchId, branches } = useSession();
  const [pick, setPick] = useState("");
  // staff: always their own branch. admin: chosen branch, else the top-bar filter, else the first branch
  const billBranchId = isAdmin ? pick || branchId || branches[0]?.id || "" : (user?.branchId ?? "");
  const billBranch = branches.find((b) => b.id === billBranchId);
  const [c, setC] = useState(EMPTY);
  const [selected, setSelected] = useState<string[]>([]);
  // null = not chosen for this bill, so the default from Settings applies
  const [pickedMode, setMode] = useState<PaymentMode | null>(null);
  const mode = pickedMode ?? settings.defaultPaymentMode;
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<Bill | null>(null);

  const chosen = services.filter((s) => selected.includes(s.id));
  const subtotal = chosen.reduce((a, b) => a + b.price, 0);
  const gst = Math.round(subtotal * settings.gstRate) / 100;
  const total = subtotal + gst;

  const toggle = (id: string) =>
    setSelected((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const [busy, setBusy] = useState(false);

  const [step, setStep] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const hideOnMobile = (i: number) => (step === i ? "" : "max-md:hidden");

  function show(i: number) {
    setStep(i);
    if (isPhone()) formRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  /** Errors for each step, in STEPS order */
  function validate() {
    const customer: Record<string, string> = {};
    if (!c.name.trim()) customer.name = "Customer name is required";
    if (!/^\d{10}$/.test(c.mobile)) customer.mobile = "Enter a 10-digit mobile or WhatsApp number";
    if (!billBranchId) customer.branch = isAdmin ? "Add a branch first (Branches page)" : "No branch assigned to your account";
    const service: Record<string, string> = {};
    if (!chosen.length) service.services = "Select at least one service";
    return [customer, service];
  }

  /** Move to a step; going forward stops at the first earlier step that is incomplete */
  function goTo(target: number) {
    const all = validate();
    const bad = all.findIndex((e, i) => i < target && Object.keys(e).length > 0);
    setErrors(bad < 0 ? {} : all[bad]);
    show(bad < 0 ? target : bad);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    // Enter / the keyboard's "Go" key on an earlier step means "next", not "save"
    if (step < STEPS.length - 1 && isPhone()) return goTo(step + 1);
    const all = validate();
    const err: Record<string, string> = Object.assign({}, ...all);
    setErrors(err);
    if (Object.keys(err).length) return show(all.findIndex((x) => Object.keys(x).length > 0));

    setBusy(true);
    let bill: Bill;
    try {
      bill = await actions.addBill({
        branchId: billBranchId,
        customer: { ...c, name: c.name.trim(), whatsapp: "" },
        serviceIds: chosen.map((s) => s.id),
        paymentMode: mode,
      });
    } catch (e) {
      return setErrors({ form: e instanceof Error ? e.message : "Could not save the bill" });
    } finally {
      setBusy(false);
    }
    setSaved(bill);
    setC(EMPTY);
    setSelected([]);
    setMode(null);
    setStep(0);
  }

  return (
    <>
      <PageHeader title="New Bill" subtitle="Enter customer details, tick the services and the bill is calculated for you." />
      <form ref={formRef} onSubmit={submit} className="grid scroll-mt-4 gap-6 xl:grid-cols-[1fr_22rem]">
        <ol className="flex items-center gap-2 md:hidden">
          {STEPS.map((label, i) => (
            <li key={label} className={`flex items-center gap-2 ${i ? "flex-1" : ""}`}>
              {i > 0 && <span className={`h-px flex-1 ${i <= step ? "bg-gold" : "bg-line"}`} />}
              <button type="button" onClick={() => goTo(i)} aria-current={i === step ? "step" : undefined} className="flex items-center gap-1.5 text-xs">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full border font-semibold ${
                    i === step ? "border-gold bg-gold text-on-accent" : i < step ? "border-gold bg-gold/10 text-gold-light" : "border-line text-muted"
                  }`}
                >
                  {i < step ? "✓" : i + 1}
                </span>
                <span className={i === step ? "font-medium text-gold-light" : "text-muted"}>{label}</span>
              </button>
            </li>
          ))}
        </ol>

        <div className={`space-y-6 ${step === 2 ? "max-md:hidden" : ""}`}>
          <Card className={hideOnMobile(0)}>
            <h2 className="mb-4 font-medium text-gold-light">Customer details</h2>
            <div className="mb-4">
              {isAdmin ? (
                <Select label="Branch" value={billBranchId} onChange={(e) => setPick(e.target.value)}>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </Select>
              ) : (
                <div>
                  <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">Branch</span>
                  <div className="rounded-xl border border-gold/30 bg-gold/10 px-3.5 py-2.5 text-sm text-gold-light">
                    {billBranch?.name ?? "—"}
                  </div>
                </div>
              )}
              {errors.branch && <span className="mt-1 block text-xs text-red-400">{errors.branch}</span>}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Customer name" value={c.name} error={errors.name} onChange={(e) => setC({ ...c, name: e.target.value })} />
              <Input
                label="Mobile / WhatsApp number"
                inputMode="numeric"
                maxLength={10}
                value={c.mobile}
                error={errors.mobile}
                onChange={(e) => setC({ ...c, mobile: e.target.value.replace(/\D/g, "") })}
              />
              <Select label="Payment mode" value={mode} onChange={(e) => setMode(e.target.value as PaymentMode)}>
                <option>Cash</option>
                <option>UPI</option>
                <option>Card</option>
              </Select>
              <div className="sm:col-span-2">
                <Textarea label="Address" value={c.address} onChange={(e) => setC({ ...c, address: e.target.value })} />
              </div>
            </div>
          </Card>

          <Card className={hideOnMobile(1)}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-medium text-gold-light">Services</h2>
              {errors.services && <span className="text-xs text-red-400">{errors.services}</span>}
            </div>
            {services.length === 0 ? (
              <p className="text-sm text-muted">No services yet. Add some from the Services page.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {services.map((s) => {
                  const on = selected.includes(s.id);
                  return (
                    <label
                      key={s.id}
                      className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm transition ${
                        on ? "border-gold bg-gold/10" : "border-line bg-surface-2 hover:border-gold-dark"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <input type="checkbox" className="h-4 w-4 accent-gold" checked={on} onChange={() => toggle(s.id)} />
                        {s.name}
                      </span>
                      <span className="text-muted">{inr(s.price)}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        <Card className={`h-fit xl:sticky xl:top-8 ${hideOnMobile(2)}`}>
          <h2 className="mb-4 font-medium text-gold-light">Bill summary</h2>
          {chosen.length === 0 ? (
            <p className="text-sm text-muted">No services selected.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {chosen.map((s) => (
                <li key={s.id} className="flex justify-between">
                  <span>{s.name}</span>
                  <span>{inr(s.price)}</span>
                </li>
              ))}
            </ul>
          )}
          <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Subtotal</dt>
              <dd>{inr(subtotal)}</dd>
            </div>
            {splitGst(gst, settings.gstRate).map((g) => (
              <div key={g.name} className="flex justify-between">
                <dt className="text-muted">
                  {g.name} ({g.rate}%)
                </dt>
                <dd>{inr(g.amount)}</dd>
              </div>
            ))}
            <div className="flex justify-between border-t border-line pt-3 text-lg font-semibold text-gold-light">
              <dt>Total</dt>
              <dd>{inr(total)}</dd>
            </div>
          </dl>
          {errors.form && <p className="mt-4 text-xs text-red-400">{errors.form}</p>}
          <Button type="submit" className="mt-5 w-full" disabled={busy}>
            {busy ? "Saving…" : "Generate bill"}
          </Button>
        </Card>

        {/* stays at the bottom of the screen so a long service list never hides it */}
        <div className="sticky bottom-0 z-20 -mx-4 -mb-4 flex gap-3 border-t border-line bg-bg/90 px-4 py-3 backdrop-blur md:hidden">
          {step > 0 && (
            <Button type="button" variant="ghost" className="flex-1" onClick={() => show(step - 1)}>
              Back
            </Button>
          )}
          {step < STEPS.length - 1 && (
            <Button key="next" type="button" className="flex-1" onClick={() => goTo(step + 1)}>
              Next
            </Button>
          )}
        </div>
      </form>
      {saved && <BillSuccess key={saved.id} bill={saved} onClose={() => setSaved(null)} />}
    </>
  );
}
