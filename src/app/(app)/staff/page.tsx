"use client";

import { useState } from "react";
import { Button, Card, Input, Modal, PageHeader, Select } from "@/components/ui";
import { actions, useSession, useStore } from "@/lib/store";
import type { User } from "@/lib/types";

type Draft = { id?: string; name: string; userId: string; password: string; branchId: string };

export default function StaffPage() {
  const { users, branches } = useStore();
  const { user: me } = useSession();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");
  const branchName = (id: string | null) => branches.find((b) => b.id === id)?.name ?? "—";

  function open(u?: User) {
    setError("");
    setDraft(
      u
        ? { id: u.id, name: u.name, userId: u.userId, password: "", branchId: u.branchId ?? "" }
        : { name: "", userId: "", password: "", branchId: branches[0]?.id ?? "" },
    );
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    const existing = draft.id ? users.find((u) => u.id === draft.id) : undefined;
    const isAdminUser = existing?.role === "admin";
    if (!draft.name.trim()) return setError("Name is required");
    if (draft.userId.trim().length < 3) return setError("User ID must be at least 3 characters");
    if ((!existing || draft.password) && draft.password.length < 6) return setError("Password must be at least 6 characters");
    if (!isAdminUser && !draft.branchId) return setError("Assign a branch");

    const input = {
      name: draft.name.trim(),
      userId: draft.userId,
      password: draft.password,
      branchId: isAdminUser ? null : draft.branchId,
    };
    const err = existing ? await actions.updateUser(existing.id, input) : await actions.addUser(input);
    if (err) return setError(err);
    setDraft(null);
  }

  const editingAdmin = draft?.id ? users.find((u) => u.id === draft.id)?.role === "admin" : false;

  return (
    <>
      <PageHeader
        title="Staff"
        subtitle="Create staff logins and assign each person to a branch."
        action={<Button onClick={() => open()} disabled={branches.length === 0}>+ Add staff</Button>}
      />
      {branches.length === 0 && <p className="mb-4 text-sm text-muted">Add a branch first, then you can assign staff to it.</p>}
      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[600px] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
              <th className="px-5 py-3">Name</th>
              <th className="px-5 py-3">User ID</th>
              <th className="px-5 py-3">Role</th>
              <th className="px-5 py-3">Branch</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-line/50 hover:bg-surface-2">
                <td className="px-5 py-3 font-medium">{u.name}</td>
                <td className="px-5 py-3 text-muted">{u.userId}</td>
                <td className="px-5 py-3">
                  <span className="rounded-full bg-gold/15 px-2.5 py-0.5 text-xs capitalize text-gold-light">{u.role}</span>
                </td>
                <td className="px-5 py-3 text-muted">{u.role === "admin" ? "All branches" : branchName(u.branchId)}</td>
                <td className="px-5 py-3 text-right">
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" className="px-3 py-1.5" onClick={() => open(u)}>
                      Edit
                    </Button>
                    {u.id !== me?.id && (
                      <Button
                        variant="danger"
                        className="px-3 py-1.5"
                        onClick={() => confirm(`Delete ${u.name}?`) && actions.deleteUser(u.id)}
                      >
                        Delete
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {draft && (
        <Modal onClose={() => setDraft(null)}>
          <form onSubmit={save} className="space-y-4">
            <h2 className="text-lg font-semibold text-gold-light">{draft.id ? "Edit user" : "Add staff"}</h2>
            <Input label="Full name" value={draft.name} autoFocus onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            <Input label="User ID (login)" value={draft.userId} autoComplete="off" onChange={(e) => setDraft({ ...draft, userId: e.target.value })} />
            <Input
              label="Password"
              type="password"
              value={draft.password}
              autoComplete="off"
              placeholder={draft.id ? "Leave blank to keep the current one" : "min 6 characters"}
              onChange={(e) => setDraft({ ...draft, password: e.target.value })}
            />
            {!editingAdmin && (
              <Select label="Assigned branch" value={draft.branchId} onChange={(e) => setDraft({ ...draft, branchId: e.target.value })}>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </Select>
            )}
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
