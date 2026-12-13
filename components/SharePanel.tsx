"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { setSharing } from "@/app/share-actions";

export default function SharePanel({
  sheetId,
  initialOn,
  sheetUrl,
}: {
  sheetId: string;
  initialOn: boolean;
  sheetUrl: string;
}) {
  const router = useRouter();
  const [on, setOn] = useState(initialOn);
  const [origin, setOrigin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => setOrigin(window.location.origin), []);
  const viewLink = `${origin}/v/${sheetId}`;

  async function toggle() {
    setBusy(true);
    setError("");
    const res = await setSharing(!on);
    setBusy(false);
    if (res.ok) {
      setOn(!on);
      router.refresh();
    } else setError(res.error ?? "Failed.");
  }

  return (
    <div>
      {error ? <p className="error">{error}</p> : null}
      <p>
        Sharing is <strong>{on ? "ON" : "OFF"}</strong>.
      </p>
      <button onClick={toggle} disabled={busy}>
        {on ? "Turn off sharing" : "Turn on sharing"}
      </button>

      {on ? (
        <div style={{ marginTop: 16 }}>
          <p>
            Viewer link:{" "}
            <input type="text" readOnly value={viewLink} style={{ width: "60%" }} />{" "}
            <button className="secondary" onClick={() => navigator.clipboard?.writeText(viewLink)}>
              Copy
            </button>
          </p>
          <p className="muted">Anyone with this link can view timetables.</p>
        </div>
      ) : null}

      <p style={{ marginTop: 16 }}>
        <a href={sheetUrl} target="_blank" rel="noreferrer">
          Open the Google Sheet in Drive →
        </a>
      </p>
    </div>
  );
}
