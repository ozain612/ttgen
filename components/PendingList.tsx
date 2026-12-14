"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { PendingSubmission } from "@/lib/kv";
import { approveSubmissions, rejectSubmission, approveAll, updatePending } from "@/app/invite-actions";
import InviteForm from "./InviteForm";

interface Named {
  id: string;
  name: string;
}

export default function PendingList({
  submissions,
  classes,
  subjects,
  periods,
  fixed,
  existingNames,
  existingSubjectNames,
}: {
  submissions: PendingSubmission[];
  classes: Named[];
  subjects: Named[];
  periods: { id: string }[];
  fixed: { day: string; periodId: string; name: string }[];
  existingNames: string[];
  existingSubjectNames: string[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const subjectName = (id: string, name?: string) =>
    name || subjects.find((s) => s.id === id)?.name || id;
  const classNameOf = (id: string) => classes.find((c) => c.id === id)?.name ?? id;
  const lower = new Set(existingNames.map((n) => n.toLowerCase()));
  const lowerSubjects = new Set(existingSubjectNames.map((n) => n.trim().toLowerCase()));
  const nearDuplicateSubjects = (s: PendingSubmission) =>
    [
      ...new Set(
        s.rows
          .filter((r) => !r.subjectId || !subjects.some((x) => x.id === r.subjectId))
          .map((r) => r.subjectName.trim())
          .filter((n) => n && lowerSubjects.has(n.toLowerCase()))
      ),
    ];

  async function run(fn: () => Promise<{ ok: boolean; error?: string }>) {
    setBusy(true);
    setError("");
    const res = await fn();
    setBusy(false);
    if (res.ok) router.refresh();
    else setError(res.error ?? "Action failed.");
  }

  if (submissions.length === 0) {
    return (
      <div>
        <p>No pending submissions.</p>
      </div>
    );
  }

  return (
    <div>
      {error ? <p className="error">{error}</p> : null}
      <div style={{ marginBottom: 12 }}>
        <button disabled={busy} onClick={() => run(() => approveAll())}>
          Approve all
        </button>
      </div>

      {submissions.map((s) => {
        const duplicate = !s.targetTeacherId && lower.has(s.name.toLowerCase());
        const nearSubjects = nearDuplicateSubjects(s);
        return (
          <div className="card" key={s.id}>
            <div className="topbar" style={{ borderBottom: "none", marginBottom: 6 }}>
              <strong>
                {s.name} {s.type === "change" ? "(change request)" : ""}
              </strong>
              <span className="muted">{s.classTeacherOf ? `Class teacher of ${classNameOf(s.classTeacherOf)}` : ""}</span>
            </div>

            {duplicate ? <p className="warn">A teacher named “{s.name}” already exists.</p> : null}
            {nearSubjects.length > 0 ? (
              <p className="warn">
                Subject near-duplicate: {nearSubjects.join(", ")} already exists. Approving will
                reuse the existing subject.
              </p>
            ) : null}

            {s.type === "change" && s.original ? (
              <table>
                <thead>
                  <tr>
                    <th>Old</th>
                    <th>New</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>{s.original.name}</td>
                    <td>{s.name}</td>
                  </tr>
                  <tr>
                    <td>{s.original.rows.map((r) => `${classNameOf(r.classId)}: ${subjectName(r.subjectId, r.subjectName)}`).join("; ") || "—"}</td>
                    <td>{s.rows.map((r) => `${classNameOf(r.classId)}: ${subjectName(r.subjectId, r.subjectName)}`).join("; ") || "—"}</td>
                  </tr>
                  <tr>
                    <td>{s.original.availability.length} availability slots</td>
                    <td>{s.availability.length} availability slots</td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <div>
                <p>
                  <strong>Classes + subjects:</strong>{" "}
                  {s.rows.map((r) => `${classNameOf(r.classId)}: ${subjectName(r.subjectId, r.subjectName)}`).join("; ") || "—"}
                </p>
                <p>
                  <strong>Availability:</strong> {s.availability.length} slot(s)
                </p>
              </div>
            )}

            <div style={{ display: "flex", gap: 8 }}>
              <button disabled={busy} onClick={() => run(() => approveSubmissions([s.id]))}>
                Approve
              </button>
              <button className="secondary" onClick={() => setEditingId(editingId === s.id ? null : s.id)}>
                Edit
              </button>
              <button className="danger" disabled={busy} onClick={() => run(() => rejectSubmission(s.id))}>
                Reject
              </button>
            </div>

            {editingId === s.id ? (
              <div style={{ marginTop: 12 }}>
                <InviteForm
                  classes={classes}
                  subjects={subjects}
                  periods={periods}
                  fixed={fixed}
                  initial={{
                    name: s.name,
                    classTeacherOf: s.classTeacherOf,
                    rows: s.rows,
                    availability: s.availability,
                  }}
                  submitLabel="Save changes"
                  successMessage="Saved."
                  onSubmit={(payload) => updatePending(s.id, payload)}
                />
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
