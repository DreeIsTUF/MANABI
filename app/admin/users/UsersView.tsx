"use client";

import { useState } from "react";
import { Plus, KeyRound, UserX, UserCheck, X } from "lucide-react";
import { PageHead } from "@/components/AppShell";
import { Panel, Th, Td } from "@/components/Ledger";
import { createUser, setUserActive, resetPassword } from "@/lib/actions";
import type { Person, Role } from "@/lib/types";

const ROLE_TONE: Record<Role, string> = {
  admin: "text-kinari",
  teacher: "text-indigo",
  student: "text-matcha-deep",
};

export function UsersView({ initialPeople }: { initialPeople: Person[] }) {
  const [people, setPeople] = useState<Person[]>(initialPeople);
  const [filter, setFilter] = useState<Role | "all">("all");
  const [toast, setToast] = useState<string | null>(null);
  const [showNew, setShowNew] = useState(false);

  // new-user form
  const [nName, setNName] = useState("");
  const [nEmail, setNEmail] = useState("");
  const [nRole, setNRole] = useState<"teacher" | "student">("student");
  const [nPass, setNPass] = useState("");
  const [formErr, setFormErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // reset-password form
  const [resetFor, setResetFor] = useState<Person | null>(null);
  const [rPass, setRPass] = useState("");
  const [rPass2, setRPass2] = useState("");
  const [rErr, setRErr] = useState<string | null>(null);
  const [rBusy, setRBusy] = useState(false);

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  async function toggleActive(p: Person) {
    setPeople((prev) =>
      prev.map((x) => (x.id === p.id ? { ...x, active: !x.active } : x))
    );
    const res = await setUserActive({ userId: p.id, active: !p.active });
    if (!res.ok) {
      // revert
      setPeople((prev) =>
        prev.map((x) => (x.id === p.id ? { ...x, active: p.active } : x))
      );
      flash(res.error);
    } else {
      flash(`${p.name} ${p.active ? "deactivated" : "reactivated"}.`);
    }
  }

  function openReset(p: Person) {
    setResetFor(p);
    setRPass("");
    setRPass2("");
    setRErr(null);
  }

  async function submitReset() {
    if (!resetFor) return;
    setRErr(null);
    if (rPass.length < 8) {
      setRErr("Password must be at least 8 characters.");
      return;
    }
    if (rPass !== rPass2) {
      setRErr("The two passwords don't match.");
      return;
    }
    setRBusy(true);
    const res = await resetPassword({ userId: resetFor.id, password: rPass });
    setRBusy(false);
    if (res.ok) {
      flash(`Password updated for ${resetFor.name}.`);
      setResetFor(null);
    } else {
      setRErr(res.error);
    }
  }

  async function addPerson() {
    setFormErr(null);
    if (nPass.length < 8) {
      setFormErr("Set a password of at least 8 characters.");
      return;
    }
    setBusy(true);
    const res = await createUser({
      name: nName,
      email: nEmail,
      role: nRole,
      password: nPass,
    });
    if (res.ok && res.data) {
      setPeople((prev) => [
        ...prev,
        {
          id: res.data!.id,
          name: nName.trim(),
          email: nEmail.trim().toLowerCase(),
          role: nRole,
          active: true,
        },
      ]);
      setShowNew(false);
      setNName("");
      setNEmail("");
      setNRole("student");
      setNPass("");
      flash(`${nName.trim()} added. Share the password you set with them.`);
    } else if (!res.ok) {
      setFormErr(res.error);
    }
    setBusy(false);
  }

  const rows = people.filter((p) => filter === "all" || p.role === filter);

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <PageHead
        title="People"
        lede="Create, deactivate, and reset the teachers and students in the institute."
      >
        <button className="btn btn-primary" onClick={() => setShowNew(true)}>
          <Plus size={16} /> Add person
        </button>
      </PageHead>

      {toast && (
        <div
          role="status"
          className="mt-6 flex items-center gap-2 rounded-lg border border-indigo/25 bg-indigo-wash px-4 py-3 text-sm text-indigo"
        >
          {toast}
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        {(["all", "admin", "teacher", "student"] as const).map((r) => (
          <button
            key={r}
            onClick={() => setFilter(r)}
            className={`rounded-lg border px-3 py-1.5 text-sm font-medium capitalize transition-colors ${
              filter === r
                ? "border-indigo bg-[color-mix(in_srgb,var(--color-indigo)_8%,transparent)] text-indigo"
                : "border-line-strong text-secondary hover:border-indigo"
            }`}
          >
            {r === "all" ? "Everyone" : `${r}s`}
          </button>
        ))}
      </div>

      <Panel className="mt-4">
        <table className="w-full">
          <thead className="border-b border-line bg-washi-deep/40">
            <tr>
              <Th>Name</Th>
              <Th>Role</Th>
              <Th>Status</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((p) => (
              <tr key={p.id} className="hover:bg-washi-deep/30">
                <Td>
                  <div className="flex items-center gap-3">
                    <div className="grid h-9 w-9 place-items-center rounded-full bg-indigo-wash text-sm font-bold text-indigo">
                      {p.name.charAt(0)}
                    </div>
                    <div>
                      <div className="font-medium text-sumi">{p.name}</div>
                      <div className="text-xs text-tertiary">{p.email}</div>
                    </div>
                  </div>
                </Td>
                <Td>
                  <span
                    className={`text-sm font-semibold capitalize ${ROLE_TONE[p.role]}`}
                  >
                    {p.role}
                  </span>
                </Td>
                <Td>
                  {p.active ? (
                    <span className="inline-flex items-center gap-1.5 text-sm text-matcha-deep">
                      <span className="h-1.5 w-1.5 rounded-full bg-matcha" />
                      Active
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-sm text-tertiary">
                      <span className="h-1.5 w-1.5 rounded-full bg-sumi-faint" />
                      Inactive
                    </span>
                  )}
                </Td>
                <Td className="text-right">
                  <div className="inline-flex items-center gap-1">
                    <button
                      onClick={() => openReset(p)}
                      title="Set a new password"
                      className="grid h-8 w-8 place-items-center rounded-lg text-tertiary transition-colors hover:bg-washi-deep hover:text-indigo"
                    >
                      <KeyRound size={15} />
                    </button>
                    <button
                      onClick={() => toggleActive(p)}
                      disabled={p.role === "admin"}
                      title={
                        p.role === "admin"
                          ? "Admins can't be deactivated here"
                          : p.active
                            ? "Deactivate"
                            : "Reactivate"
                      }
                      className={`grid h-8 w-8 place-items-center rounded-lg transition-colors disabled:opacity-30 ${
                        p.active
                          ? "text-tertiary hover:bg-[color-mix(in_srgb,var(--color-hanko)_10%,transparent)] hover:text-hanko"
                          : "text-tertiary hover:bg-[color-mix(in_srgb,var(--color-matcha)_12%,transparent)] hover:text-matcha-deep"
                      }`}
                    >
                      {p.active ? <UserX size={15} /> : <UserCheck size={15} />}
                    </button>
                  </div>
                </Td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      {resetFor && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <div
            className="absolute inset-0 bg-sumi/40"
            onClick={() => setResetFor(null)}
          />
          <div className="ledger relative w-full max-w-md bg-washi p-6 rise">
            <button
              onClick={() => setResetFor(null)}
              className="absolute right-4 top-4 text-tertiary hover:text-sumi"
              aria-label="Close"
            >
              <X size={18} />
            </button>
            <h2 className="text-lg font-bold text-sumi">Set a new password</h2>
            <p className="mt-1 text-sm text-secondary">
              For <span className="font-medium text-sumi">{resetFor.name}</span>{" "}
              <span className="text-tertiary">({resetFor.email})</span>. Share it
              with them directly — they can change it later.
            </p>
            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-sumi">
                  New password
                </span>
                <input
                  type="text"
                  className="field font-[family-name:var(--font-mono)]"
                  placeholder="at least 6 characters"
                  value={rPass}
                  onChange={(e) => setRPass(e.target.value)}
                  autoFocus
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-sumi">
                  Confirm password
                </span>
                <input
                  type="text"
                  className="field font-[family-name:var(--font-mono)]"
                  placeholder="re-enter the password"
                  value={rPass2}
                  onChange={(e) => setRPass2(e.target.value)}
                />
              </label>
              {rErr && (
                <p className="rounded-lg bg-[color-mix(in_srgb,var(--color-hanko)_10%,#fff)] px-3 py-2 text-sm text-hanko-deep">
                  {rErr}
                </p>
              )}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button className="btn btn-ghost" onClick={() => setResetFor(null)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={submitReset}
                disabled={rBusy}
              >
                {rBusy ? "Saving…" : "Set password"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showNew && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <div
            className="absolute inset-0 bg-sumi/40"
            onClick={() => setShowNew(false)}
          />
          <div className="ledger relative w-full max-w-md bg-washi p-6 rise">
            <button
              onClick={() => setShowNew(false)}
              className="absolute right-4 top-4 text-tertiary hover:text-sumi"
              aria-label="Close"
            >
              <X size={18} />
            </button>
            <h2 className="text-lg font-bold text-sumi">Add a person</h2>
            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-sumi">
                  Full name
                </span>
                <input
                  className="field"
                  placeholder="e.g. Kenji Sato"
                  value={nName}
                  onChange={(e) => setNName(e.target.value)}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-sumi">
                  Email
                </span>
                <input
                  className="field"
                  placeholder="name@lingua.nest"
                  value={nEmail}
                  onChange={(e) => setNEmail(e.target.value)}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-sumi">
                  Role
                </span>
                <select
                  className="field"
                  value={nRole}
                  onChange={(e) =>
                    setNRole(e.target.value as "teacher" | "student")
                  }
                >
                  <option value="teacher">Teacher</option>
                  <option value="student">Student</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-sumi">
                  Initial password
                </span>
                <input
                  className="field"
                  type="password"
                  autoComplete="new-password"
                  placeholder="at least 8 characters"
                  value={nPass}
                  onChange={(e) => setNPass(e.target.value)}
                />
              </label>
              {formErr && (
                <p className="rounded-lg bg-[color-mix(in_srgb,var(--color-hanko)_10%,#fff)] px-3 py-2 text-sm text-hanko-deep">
                  {formErr}
                </p>
              )}
              <p className="text-xs text-tertiary">
                You choose the password and pass it on — there is no shared
                default. You can change it later from the key icon.
              </p>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button className="btn btn-ghost" onClick={() => setShowNew(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={addPerson} disabled={busy}>
                {busy ? "Adding…" : "Add person"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
