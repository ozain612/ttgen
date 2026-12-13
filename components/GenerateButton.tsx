"use client";

import { useState } from "react";

interface Result {
  ok: boolean;
  message: string;
  study?: number;
  proxy?: number;
  warnings?: string[];
  error?: string;
}

export default function GenerateButton() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  async function run() {
    if (!confirm("Generate a new master timetable? This replaces the current one.")) return;
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch("/api/admin/generate", { method: "POST" });
      const data = (await res.json()) as Result;
      setResult(data);
    } catch (e) {
      setResult({ ok: false, message: "Request failed", error: String(e) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button onClick={run} disabled={busy}>
        {busy ? "Generating…" : "2. Generate Master Timetable"}
      </button>
      {result && (
        <div className="card">
          {result.ok ? (
            <>
              <p>
                Done. Study periods: <strong>{result.study}</strong>, proxy periods:{" "}
                <strong>{result.proxy}</strong>.
              </p>
              {result.warnings && result.warnings.length > 0 ? (
                <div className="warn">
                  <strong>Warnings</strong>
                  <ul>
                    {result.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="muted">No warnings.</p>
              )}
            </>
          ) : (
            <p className="error">{result.error || result.message}</p>
          )}
        </div>
      )}
    </div>
  );
}
