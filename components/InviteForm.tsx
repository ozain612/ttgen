"use client";

import { useState } from "react";
import type { PendingRow } from "@/lib/kv";
import type { InvitePayload } from "@/app/invite-actions";
import AvailabilityGrid from "./AvailabilityGrid";
import { S_CCA, S_PROXY, S_STUDY } from "@/lib/types";

interface Named {
  id: string;
  name: string;
}

const HIDDEN_SUBJECTS = new Set<string>([S_CCA, S_STUDY, S_PROXY]);

export default function InviteForm({
  classes,
  subjects,
  periods,
  fixed,
  initial,
  submitLabel,
  successMessage,
  onSubmit,
}: {
  classes: Named[];
  subjects: Named[];
  periods: { id: string }[];
  fixed: { day: string; periodId: string; name: string }[];
  initial: InvitePayload;
  submitLabel: string;
  successMessage: string;
  onSubmit: (payload: InvitePayload) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [name, setName] = useState(initial.name);
  const [classTeacherOf, setClassTeacherOf] = useState(initial.classTeacherOf ?? "");
  const [rows, setRows] = useState<PendingRow[]>(initial.rows);
  const [availability, setAvailability] = useState<string[]>(initial.availability);
  const subjectOptions = subjects.filter(
    (s) => !HIDDEN_SUBJECTS.has(s.id) && !s.id.startsWith("F_")
  );
  const [pickClass, setPickClass] = useState(classes[0]?.id ?? "");
  const [pickSubject, setPickSubject] = useState("");
  const [otherName, setOtherName] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const ready = classes.length > 0 && periods.length > 0;

  function addRow() {
    if (!pickClass) return;
    let subjectId = "";
    let subjectName = "";
    if (pickSubject === "__other__") {
      subjectName = otherName.trim().replace(/\s+/g, " ");
      if (!subjectName) return;
    } else {
      subjectId = pickSubject;
      if (!subjectId) return;
      subjectName = subjects.find((s) => s.id === subjectId)?.name ?? subjectId;
    }
    const dup = rows.some((r) =>
      r.classId === pickClass &&
      (subjectId
        ? r.subjectId === subjectId
        : r.subjectName.trim().toLowerCase() === subjectName.toLowerCase())
    );
    if (dup) return;
    setRows([...rows, { classId: pickClass, subjectId, subjectName }]);
    if (pickSubject === "__other__") setOtherName("");
  }

  const classNameOf = (id: string) => classes.find((c) => c.id === id)?.name ?? id;

  async function submit() {
    setBusy(true);
    setError("");
    const res = await onSubmit({ name, classTeacherOf: classTeacherOf || null, rows, availability });
    setBusy(false);
    if (res.ok) {
      setDone(true);
      setRows([]);
      setName("");
      setClassTeacherOf("");
      setAvailability([]);
    } else setError(res.error ?? "Could not submit.");
  }

  if (done) {
    return (
      <div className="card">
        <p>{successMessage}</p>
        <button className="secondary" onClick={() => setDone(false)}>
          Submit another
        </button>
      </div>
    );
  }

  return (
    <div>
      {error ? <p className="error">{error}</p> : null}
      {!ready ? (
        <p className="warn">
          The admin has not set up classes/periods yet. Please check back later.
        </p>
      ) : null}
      <div className="form-row">
        <label>Name</label>
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="form-row">
        <label>Class teacher of (optional)</label>
        <select value={classTeacherOf} onChange={(e) => setClassTeacherOf(e.target.value)}>
          <option value="">—</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <h2>Class + Subject</h2>
      <div className="form-row">
        <select value={pickClass} onChange={(e) => setPickClass(e.target.value)}>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>{" "}
        <select value={pickSubject} onChange={(e) => setPickSubject(e.target.value)}>
          <option value="" disabled>
            Select subject...
          </option>
          {subjectOptions.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
          <option value="__other__">Other…</option>
        </select>{" "}
        {pickSubject === "__other__" ? (
          <input
            type="text"
            placeholder="Subject name"
            value={otherName}
            onChange={(e) => setOtherName(e.target.value)}
          />
        ) : null}{" "}
        <button type="button" onClick={addRow}>
          + Add row
        </button>
      </div>
      {rows.length > 0 ? (
        <table>
          <thead>
            <tr>
              <th>Class</th>
              <th>Subject</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td>{classNameOf(r.classId)}</td>
                <td>{r.subjectName || r.subjectId}</td>
                <td>
                  <button type="button" className="secondary" onClick={() => setRows(rows.filter((_, j) => j !== i))}>
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="muted">No rows yet.</p>
      )}

      <h2>Weekly Availability</h2>
      <AvailabilityGrid periods={periods} value={availability} onChange={setAvailability} fixed={fixed} />

      <div style={{ marginTop: 20 }}>
        <button onClick={submit} disabled={busy || !ready}>
          {busy ? "Sending…" : submitLabel}
        </button>
      </div>
    </div>
  );
}
