"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createInvite, setInviteOpen, revokeInviteLink } from "@/app/invite-actions";

export default function InviteBox({
  available,
  invite,
  pendingCount,
}: {
  available: boolean;
  invite: { secret: string; open: boolean } | null;
  pendingCount: number;
}) {
  const router = useRouter();
  const [origin, setOrigin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => setOrigin(window.location.origin), []);

  async function run(fn: () => Promise<{ ok: boolean; error?: string }>) {
    setBusy(true);
    setError("");
    const res = await fn();
    setBusy(false);
    if (res.ok) router.refresh();
    else setError(res.error ?? "Action failed.");
  }

  const link = invite ? `${origin}/join/${invite.secret}` : "";

  return (
    <div className="card">
      <strong>Teacher invite</strong>
      {!available ? (
        <p className="muted">Teacher invites need Redis. See checkpoint.md.</p>
      ) : (
        <>
          {error ? <p className="error">{error}</p> : null}
          {!invite ? (
            <div>
              <p className="muted">Create one shared link for all teachers to submit their details.</p>
              <button disabled={busy} onClick={() => run(() => createInvite(false))}>
                Create teacher invite link
              </button>
            </div>
          ) : (
            <div>
              <p>
                <input type="text" readOnly value={link} style={{ width: "60%" }} />{" "}
                <button
                  className="secondary"
                  onClick={() => navigator.clipboard?.writeText(link)}
                >
                  Copy
                </button>
              </p>
              <p className="muted">Submissions are {invite.open ? "OPEN" : "CLOSED"}.</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button className="secondary" disabled={busy} onClick={() => run(() => createInvite(true))}>
                  Regenerate
                </button>
                <button className="secondary" disabled={busy} onClick={() => run(() => setInviteOpen(!invite.open))}>
                  {invite.open ? "Close submissions" : "Open submissions"}
                </button>
                <button className="danger" disabled={busy} onClick={() => run(() => revokeInviteLink())}>
                  Revoke
                </button>
                <a className="btn" href="/admin/teachers/pending">
                  Pending ({pendingCount})
                </a>
              </div>
            </div>
          )}
        </>
      )}
      {available && !invite ? (
        <p style={{ marginTop: 8 }}>
          <a className="btn" href="/admin/teachers/pending">
            Pending ({pendingCount})
          </a>
        </p>
      ) : null}
    </div>
  );
}
