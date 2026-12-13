"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { addAbsent, deleteAbsent, generateSubstitution } from "@/app/actions";

export default function SubstitutionPanel({
  teachers,
  initialAbsent,
}: {
  teachers: { id: string; name: string }[];
  initialAbsent: string[];
}) {
  const router = useRouter();
  const [absent, setAbsent] = useState<string[]>(initialAbsent);
  const [pick, setPick] = useState(teachers[0]?.id ?? "");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const nameOf = (id: string) => teachers.find((t) => t.id === id)?.name ?? id;

  async function onAdd() {
    if (!pick) return;
    const res = await addAbsent(pick);
    if (res.ok) {
      setAbsent([...new Set([...absent, pick])]);
      router.refresh();
    } else setMessage(res.error);
  }

  async function onDelete(id: string) {
    const res = await deleteAbsent(id);
    if (res.ok) {
      setAbsent(absent.filter((a) => a !== id));
      router.refresh();
    }
  }

  async function onGenerate() {
    setBusy(true);
    setMessage("");
    const res = await generateSubstitution();
    setBusy(false);
    if (res.ok) {
      setMessage(
        `Done. ${res.changes} changes, ${res.proxies} proxy period(s), ${res.studies} study period(s).`
      );
      router.refresh();
    } else setMessage(res.error);
  }

  return (
    <div>
      <div className="form-row">
        <select value={pick} onChange={(e) => setPick(e.target.value)}>
          {teachers.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} ({t.id})
            </option>
          ))}
        </select>{" "}
        <button onClick={onAdd}>+ Add</button>
      </div>

      <div style={{ margin: "12px 0" }}>
        <button onClick={onGenerate} disabled={busy || absent.length === 0}>
          {busy ? "Generating…" : "Generate Temporary Substitution Timetable"}
        </button>
      </div>
      {message ? <p className="warn">{message}</p> : null}

      <h2>Current Absent List</h2>
      {absent.length === 0 ? (
        <p className="muted">No teachers on the absent list.</p>
      ) : (
        <ul>
          {absent.map((id) => (
            <li key={id}>
              {nameOf(id)}{" "}
              <button className="secondary" onClick={() => onDelete(id)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
