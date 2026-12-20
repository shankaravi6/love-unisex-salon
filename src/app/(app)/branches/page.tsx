"use client";

import { useState } from "react";
import { Button, Card, Input, Modal, PageHeader } from "@/components/ui";
import { actions, useStore } from "@/lib/store";
import { GSTIN_PATTERN, type Branch } from "@/lib/types";

type Draft = { id?: string; name: string; code: string; address: string; phone: string; gstin?: string };
const EMPTY: Draft = { name: "", code: "", address: "", phone: "", gstin: "" };

export default function BranchesPage() {
  const { branches, users, bills } = useStore();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");

  function open(b?: Branch) {
    setError("");
    setDraft(b ? { ...b } : EMPTY);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    if (!draft.name.trim()) return setError("Branch name is required");
    if (!/^[A-Za-z0-9]{2,5}$/.test(draft.code.trim())) return setError("Code must be 2–5 letters/numbers (used in invoice numbers)");
    const gstin = (draft.gstin ?? "").trim();
    if (gstin && !GSTIN_PATTERN.test(gstin)) return setError("Enter a valid 15 character GSTIN");
    const data = { name: draft.name.trim(), code: draft.code, address: draft.address.trim(), phone: draft.phone.trim(), gstin };
    const err = draft.id ? await actions.updateBranch({ id: draft.id, ...data }) : await actions.addBranch(data);
    if (err) return setError(err);
    setDraft(null);
  }

  return (
    <>
      <PageHeader
        title="Branches"
        subtitle="Add salon branches, then assign staff to them."
        action={<Button onClick={() => open()}>+ Add branch</Button>}
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {branches.map((b) => {
          const staff = users.filter((u) => u.branchId === b.id);
          return (
            <Card key={b.id} className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-display text-lg font-semibold text-gold-light">{b.name}</p>
                  <p className="text-xs text-muted">Invoice prefix: {b.code}</p>
                </div>
                <span className="rounded-full bg-gold/15 px-2.5 py-0.5 text-xs text-gold-light">{b.code}</span>
              </div>
              <p className="text-sm text-muted">{b.address || "No address"}</p>
              <p className="text-sm text-muted">{b.phone || "No phone"}</p>
              <p className="text-sm text-muted">{b.gstin ? `GSTIN: ${b.gstin}` : "No GSTIN"}</p>
              <div className="flex gap-4 border-t border-line pt-3 text-sm">
                <span>
                  <b className="text-gold-light">{staff.length}</b> staff
                </span>
                <span>
                  <b className="text-gold-light">{bills.filter((x) => x.branchId === b.id).length}</b> bills
                </span>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" className="px-3 py-1.5" onClick={() => open(b)}>
                  Edit
                </Button>
                <Button
                  variant="danger"
                  className="px-3 py-1.5"
                  onClick={() => confirm(`Delete ${b.name}?`) && actions.deleteBranch(b.id)}
                >
                  Delete
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
      {branches.length === 0 && <p className="text-sm text-muted">No branches yet.</p>}

      {draft && (
        <Modal onClose={() => setDraft(null)}>
          <form onSubmit={save} className="space-y-4">
            <h2 className="text-lg font-semibold text-gold-light">{draft.id ? "Edit branch" : "Add branch"}</h2>
            <Input label="Branch name" value={draft.name} autoFocus onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            <Input
              label="Code (invoice prefix)"
              value={draft.code}
              maxLength={5}
              placeholder="e.g. DTN"
              onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })}
            />
            <Input label="Address" value={draft.address} onChange={(e) => setDraft({ ...draft, address: e.target.value })} />
            <Input label="Phone" value={draft.phone} inputMode="numeric" onChange={(e) => setDraft({ ...draft, phone: e.target.value.replace(/\D/g, "") })} />
            <Input
              label="GST number (GSTIN)"
              value={draft.gstin ?? ""}
              maxLength={15}
              placeholder="e.g. 33ABCDE1234F1Z5"
              onChange={(e) => setDraft({ ...draft, gstin: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })}
            />
            {error && <p className="text-xs text-red-400">{error}</p>}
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
