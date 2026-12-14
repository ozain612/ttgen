"use client";

import { DAYS } from "@/lib/types";

export default function AvailabilityGrid({
  periods,
  value,
  onChange,
  fixed,
}: {
  periods: { id: string }[];
  value: string[];
  onChange: (next: string[]) => void;
  fixed?: { day: string; periodId: string; name: string }[];
}) {
  const set = new Set(value);
  const has = (day: string, p: string) => set.has(`${day}|${p}`);
  const fixedMap = new Map((fixed ?? []).map((f) => [`${f.day}|${f.periodId}`, f.name]));

  function toggle(day: string, p: string) {
    const key = `${day}|${p}`;
    const next = new Set(set);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    onChange([...next]);
  }

  function applyMondayToAll() {
    const next = new Set(set);
    for (const day of DAYS) {
      if (day === "Monday") continue;
      for (const p of periods) {
        if (fixedMap.has(`${day}|${p.id}`)) continue;
        const key = `${day}|${p.id}`;
        if (has("Monday", p.id)) next.add(key);
        else next.delete(key);
      }
    }
    onChange([...next]);
  }

  return (
    <div>
      <table className="avail">
        <thead>
          <tr>
            <th></th>
            {periods.map((p) => (
              <th key={p.id}>{p.id}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DAYS.map((day) => (
            <tr key={day}>
              <th style={{ textAlign: "left", padding: "0 6px" }}>{day}</th>
              {periods.map((p) => {
                const fixedName = fixedMap.get(`${day}|${p.id}`);
                return (
                  <td
                    key={p.id}
                    className={fixedName ? "fixed" : has(day, p.id) ? "on" : "off"}
                    onClick={fixedName ? undefined : () => toggle(day, p.id)}
                    title={fixedName ? `${day} ${p.id}: ${fixedName} (fixed)` : `${day} ${p.id}`}
                  >
                    {fixedName ?? null}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <button type="button" className="secondary" onClick={applyMondayToAll} style={{ marginTop: 8 }}>
        Apply Monday to All
      </button>
    </div>
  );
}
