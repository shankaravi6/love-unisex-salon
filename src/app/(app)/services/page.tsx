"use client";

import { useState } from "react";
import { Button, Input, Modal, PageHeader } from "@/components/ui";
import { actions, useStore } from "@/lib/store";
import { inr } from "@/lib/format";
import type { Service } from "@/lib/types";

type Draft = { id?: string; name: string; price: string };

export default function ServicesPage() {
  const { services, settings } = useStore();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    const price = Number(draft.price);
    const name = draft.name.trim();
    if (!name) return setError("Service name is required");
    if (!Number.isFinite(price) || price <= 0) return setError("Enter a valid amount");
    const err = draft.id ? await actions.updateService({ id: draft.id, name, price }) : await actions.addService(name, price);
    if (err) return setError(err);
    setDraft(null);
    setError("");
  }

  const open = (s?: Service) => {
    setError("");
    setDraft(s ? { id: s.id, name: s.name, price: String(s.price) } : { name: "", price: "" });
  };

  return (
    <>
      <PageHeader
        title="Services"
        subtitle="These appear as checkboxes on the billing page."
        action={<Button onClick={() => open()}>+ Add service</Button>}
      />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {services.map((s) => (
          <article
            key={s.id}
            className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface text-center shadow-[var(--card-shadow)] transition duration-200 hover:-translate-y-1 hover:border-gold"
          >
            <div className="bg-hex flex flex-col items-center bg-gradient-to-b from-gold/15 to-transparent px-4 pb-5 pt-6">
              <h2 className="text-lg font-semibold text-ink">{s.name}</h2>
              <div className="ornament mt-2 w-24 text-[0.5rem]">
                <span>◆</span>
              </div>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-gold-light">{inr(s.price)}</p>
              <p className="text-xs text-muted">+ {settings.gstRate}% GST</p>
            </div>
            <div className="mt-auto grid grid-cols-2 divide-x divide-line border-t border-line text-sm">
              <button onClick={() => open(s)} className="py-3 text-muted transition hover:bg-gold/15 hover:text-gold-light">
                Edit
              </button>
              <button
                onClick={() => confirm(`Delete "${s.name}"?`) && actions.deleteService(s.id)}
                className="py-3 text-muted transition hover:bg-red-500/10 hover:text-red-400"
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>
      {services.length === 0 && <p className="text-sm text-muted">No services yet.</p>}

      {draft && (
        <Modal onClose={() => setDraft(null)}>
          <form onSubmit={save} className="space-y-4">
            <h2 className="text-lg font-semibold text-gold-light">{draft.id ? "Edit service" : "Add service"}</h2>
            <Input label="Service name" value={draft.name} autoFocus onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            <Input
              label="Amount (₹)"
              type="number"
              min="1"
              step="any"
              value={draft.price}
              error={error}
              onChange={(e) => setDraft({ ...draft, price: e.target.value })}
            />
            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="ghost" onClick={() => setDraft(null)}>
                Cancel
              </Button>
              <Button type="submit">Save</Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
