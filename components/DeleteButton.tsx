"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ActionResult } from "@/app/actions";

export default function DeleteButton({
  id,
  action,
  confirmText = "Delete this item? This cannot be undone.",
}: {
  id: string;
  action: (id: string) => Promise<ActionResult>;
  confirmText?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function go() {
    if (!confirm(confirmText)) return;
    setBusy(true);
    await action(id);
    setBusy(false);
    router.refresh();
  }

  return (
    <button className="danger" onClick={go} disabled={busy}>
      {busy ? "…" : "Delete"}
    </button>
  );
}
