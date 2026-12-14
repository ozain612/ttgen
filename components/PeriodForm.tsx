"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { savePeriod } from "@/app/actions";

export default function PeriodForm({
  isNew,
  initial,
}: {
  isNew: boolean;
  initial: { id: string; start: string; end: string };
}) {
  const router = useRouter();
  const [id, setId] = useState(initial.id);
  const [start, setStart] = useState(initial.start);
  const [end, setEnd] = useState(initial.end);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setError("");
    const res = await savePeriod({ id, start, end }, isNew);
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

      <div style={{ marginTop: 20 }}>
        <button onClick={save} disabled={busy}>
          {busy ? "Saving…" : isNew ? "Save Period" : "Update Period"}
        </button>
      </div>
    </div>
  );
}
