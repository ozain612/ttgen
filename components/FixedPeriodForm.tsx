"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DAYS } from "@/lib/types";
import { saveFixedPeriod } from "@/app/actions";

export default function FixedPeriodForm({
  isNew,
  initial,
  periods,
}: {
  isNew: boolean;
  initial: { id: string; name: string; days: string[]; periodIds: string[] };
  periods: { id: string; start: string; end: string }[];
}) {
  const router = useRouter();
  const [name, setName] = useState(initial.name);
  const [days, setDays] = useState<string[]>(initial.days);
  const [periodIds, setPeriodIds] = useState<string[]>(initial.periodIds);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function toggle(list: string[], value: string): string[] {
    return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
  }

  async function save() {
    setBusy(true);
    setError("");
    const res = await saveFixedPeriod({ id: initial.id, name, days, periodIds }, isNew);
    setBusy(false);
    if (res.ok) router.push("/admin/periods");
    else setError(res.error);
  }

  return (
    <div className="page">
      <a className="back" href="/admin/periods">
        ← Back
      </a>
      <h1>{isNew ? "Add New Fixed Period" : "Edit Fixed Period"}</h1>
      {error ? <p className="error">{error}</p> : null}

      <div className="form-row">
        <label>Name</label>
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} />
      </div>

      <div className="form-row">
        <label>Days</label>
        {DAYS.map((d) => (
          <label key={d} style={{ minWidth: 0, marginRight: 12 }}>
            <input
              type="checkbox"
              checked={days.includes(d)}
              onChange={() => setDays(toggle(days, d))}
            />{" "}
            {d}
          </label>
        ))}
      </div>

      <div className="form-row">
        <label>Periods</label>
        {periods.length === 0 ? <span className="muted">Add periods first.</span> : null}
        {periods.map((p) => (
          <label key={p.id} style={{ minWidth: 0, marginRight: 12 }}>
            <input
              type="checkbox"
              checked={periodIds.includes(p.id)}
              onChange={() => setPeriodIds(toggle(periodIds, p.id))}
            />{" "}
            {p.id}
            {p.start || p.end ? ` (${p.start}–${p.end})` : ""}
          </label>
        ))}
      </div>

      <div style={{ marginTop: 20 }}>
        <button onClick={save} disabled={busy}>
          {busy ? "Saving…" : isNew ? "Save Fixed Period" : "Update Fixed Period"}
        </button>
      </div>
    </div>
  );
}
