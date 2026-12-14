"use client";

import { useState } from "react";
import type { InviteState, InviteTeacher, PendingSubmission } from "@/lib/kv";
import type { InvitePayload } from "@/app/invite-actions";
import { submitInvite } from "@/app/invite-actions";
import InviteForm from "./InviteForm";

interface Named {
  id: string;
  name: string;
}

function rowText(rows: { subjectName: string }[]): string {
  return [...new Set(rows.map((r) => r.subjectName))].join(", ");
}

export default function JoinClient({
  invite,
  pending,
}: {
  invite: InviteState;
  pending: PendingSubmission[];
}) {
  const { classes, subjects, periods, fixed, teachers, secret } = invite;

  const [editing, setEditing] = useState(false);
  const [term, setTerm] = useState("");
  const [target, setTarget] = useState<string | null>(null);
  const [formInitial, setFormInitial] = useState<InvitePayload>({
    name: "",
    classTeacherOf: null,
    rows: [],
    availability: [],
  });
  const [formKey, setFormKey] = useState(0);

  const search = [
    ...teachers.map((t: InviteTeacher) => ({
      key: `t-${t.id}`,
      number: t.id,
      name: t.name,
      subjectText: rowText(t.rows),
      payload: {
        name: t.name,
        classTeacherOf: t.classTeacherOf,
        rows: t.rows,
        availability: t.availability,
      } as InvitePayload,
      targetId: t.id as string | null,
    })),
    ...pending.map((p) => ({
      key: `p-${p.id}`,
      number: "Pending",
      name: p.name,
      subjectText: rowText(p.rows),
      payload: {
        name: p.name,
        classTeacherOf: p.classTeacherOf,
        rows: p.rows,
        availability: p.availability,
      } as InvitePayload,
      targetId: p.targetTeacherId,
    })),
  ];

  const q = term.trim().toLowerCase();
  const filtered = q
    ? search.filter(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          e.number.toLowerCase().includes(q) ||
          e.subjectText.toLowerCase().includes(q)
      )
    : search;

  function pick(entry: (typeof search)[number]) {
    setTarget(entry.targetId);
    setFormInitial(entry.payload);
    setFormKey((k) => k + 1);
    setEditing(false);
    setTerm("");
  }

  return (
    <div>
      <div style={{ marginBottom: 12 }}>
        <button className="secondary" onClick={() => setEditing((v) => !v)}>
          {editing ? "Close search" : "Already submitted? Edit"}
        </button>
      </div>

      {editing && (
        <div className="card">
          <p className="muted">Type your name, a subject, or your number to find your entry.</p>
          <input
            type="text"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Name, subject or number"
            style={{ width: "100%" }}
          />
          <table>
            <thead>
              <tr>
                <th>No.</th>
                <th>Name</th>
                <th>Subject(s)</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} className="muted">
                    No matches.
                  </td>
                </tr>
              ) : (
                filtered.map((e) => (
                  <tr key={e.key}>
                    <td>{e.number}</td>
                    <td>{e.name}</td>
                    <td>{e.subjectText}</td>
                    <td>
                      <button className="secondary" onClick={() => pick(e)}>
                        Select
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      <InviteForm
        key={formKey}
        classes={classes as Named[]}
        subjects={subjects as Named[]}
        periods={periods}
        fixed={fixed ?? []}
        initial={formInitial}
        submitLabel={target ? "Submit changes" : "Submit"}
        successMessage="Sent to the admin for approval."
        onSubmit={(payload) => submitInvite(secret, payload, target)}
      />
    </div>
  );
}
