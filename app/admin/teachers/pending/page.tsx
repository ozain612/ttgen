import { loadAll } from "@/lib/data";
import { kvAvailable } from "@/lib/kv";
import { listPendingForAdmin } from "@/app/invite-actions";
import PendingList from "@/components/PendingList";

export default async function PendingPage() {
  const loaded = await loadAll();
  const pending = kvAvailable() ? await listPendingForAdmin() : [];

  return (
    <div className="page">
      <a className="back" href="/admin/teachers">
        ← Back
      </a>
      <h1>Pending submissions</h1>
      {!kvAvailable() ? (
        <p className="warn">Teacher invites need Redis (see checkpoint.md).</p>
      ) : (
        <PendingList
          submissions={pending}
          classes={loaded.classes}
          subjects={loaded.subjects}
          periods={loaded.data.periods.map((p) => ({ id: p.id }))}
          fixed={loaded.data.fixedBlocks.map((b) => ({ day: b.day, periodId: b.periodId, name: b.name }))}
          existingNames={loaded.teachers.map((t) => t.name)}
          existingSubjectNames={[
            ...loaded.subjects.map((s) => s.name),
            ...loaded.data.fixedBlocks.map((b) => b.name),
          ]}
        />
      )}
    </div>
  );
}
