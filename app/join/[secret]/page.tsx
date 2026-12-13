import { getSheetIdForSecret, getInvite, kvAvailable, listPending } from "@/lib/kv";
import JoinClient from "@/components/JoinClient";

export default async function JoinPage({ params }: { params: Promise<{ secret: string }> }) {
  const { secret } = await params;

  if (!kvAvailable()) {
    return (
      <main className="page">
        <h1>Teacher details</h1>
        <p className="warn">Teacher invites need Redis (see checkpoint.md).</p>
      </main>
    );
  }

  const sheetId = await getSheetIdForSecret(secret);
  const invite = sheetId ? await getInvite(sheetId) : null;
  if (!sheetId || !invite) {
    return (
      <main className="page">
        <h1>Teacher details</h1>
        <p>This link is not valid.</p>
      </main>
    );
  }

  if (!invite.open) {
    return (
      <main className="page">
        <h1>Teacher details</h1>
        <p>Submissions are currently closed.</p>
      </main>
    );
  }

  const pending = await listPending(sheetId);

  return (
    <main className="page">
      <h1>Teacher details</h1>
      <p className="muted">Fill in your name, classes and subjects, and weekly availability.</p>
      <JoinClient invite={invite} pending={pending} />
    </main>
  );
}
