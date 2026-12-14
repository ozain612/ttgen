"use client";

import { useState } from "react";
import { loadDefaults } from "@/app/actions";

export default function LoadDefaultsButton() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function run() {
    setBusy(true);
    setMsg("");
    try {
      const res = await loadDefaults();
      if (!res.ok) {
        setMsg(res.error);
        return;
      }
      setMsg(
        res.addedClasses || res.addedPeriods || res.addedFixed
          ? `Added ${res.addedClasses} classes, ${res.addedPeriods} periods and ${res.addedFixed} fixed periods.`
          : "All default classes, periods and fixed periods are already present."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ marginTop: 12 }}>
      <button className="secondary" onClick={run} disabled={busy}>
        {busy ? "Loading…" : "Load default classes and periods"}
      </button>
      {msg ? (
        <p className="muted" style={{ marginTop: 8 }}>
          {msg}
        </p>
      ) : null}
    </div>
  );
}
