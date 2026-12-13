"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DAYS } from "@/lib/types";
import { savePeriod } from "@/app/actions";

export default function PeriodForm({
  isNew,
  initial,
}: {
  isNew: boolean;
  initial: { id: string; start: string; end: string; fixedDay: string | null };
}) {
  const router = useRouter();
  const [id, setId] = useState(initial.id);
  const [start, setStart] = useState(initial.start);
  const [end, setEnd] = useState(initial.end);
  const [isFixed, setIsFixed] = useState(!!initial.fixedDay);
  const [day, setDay] = useState(initial.fixedDay ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save() {
    if (isFixed && !day) {
      setError("A fixed period needs a day.");
      return;
    }
    setBusy(true);
    setError("");
    const res = await savePeriod({ id, start, end, fixedDay: isFixed ? day : null }, isNew);
    setBusy(false);
    if (res.ok) router.push("/admin/periods");
    else setError(res.error);
  }

  return (
    <div className="page">
      <a className="back" href="/admin/periods">
        ← Back
      </a>
      <h1>{isNew ? "Add New Period" : "Edit Period"}</h1>
      {error ? <p className="error">{error}</p> : null}

      <div className="form-row">
        <label>Period ID</label>
        <input type="text" value={id} onChange={(e) => setId(e.target.value)} readOnly={!isNew} />
      </div>
      <div className="form-row">
        <label>Start Time</label>
        <input type="time" value={start} onChange={(e) => setStart(e.target.value)} />
      </div>
      <div className="form-row">
        <label>End Time</label>
        <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
      </div>
      <div className="form-row">
        <label>
          <input type="checkbox" checked={isFixed} onChange={(e) => setIsFixed(e.target.checked)} /> Is this a
          fixed period?
        </label>
        {isFixed && (
          <select value={day} onChange={(e) => setDay(e.target.value)}>
            <option value="">— choose day —</option>
            {DAYS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        )}
      </div>

      <div style={{ marginTop: 20 }}>
        <button onClick={save} disabled={busy}>
          {busy ? "Saving…" : isNew ? "Save Period" : "Update Period"}
        </button>
      </div>
    </div>
  );
}
