import { loadAll } from "@/lib/data";
import { kvAvailable, listPending } from "@/lib/kv";
import { refreshInviteSnapshot } from "@/lib/invite-snapshot";
import { deleteTeacher } from "@/app/actions";
import DeleteButton from "@/components/DeleteButton";
import InviteBox from "@/components/InviteBox";

export default async function TeachersPage() {
  const loaded = await loadAll();
  const subjectName = new Map(loaded.subjects.map((s) => [s.id, s.name]));
  const className = new Map(loaded.classes.map((c) => [c.id, c.name]));

  const available = kvAvailable();
  // Rebuild the invite snapshot from current data on every load so the link never needs regenerating.
  const invite = available ? await refreshInviteSnapshot(loaded) : null;
  const pendingCount = available ? (await listPending(loaded.sheetId)).length : 0;

  function subjectsShort(teacherId: string) {
    const subs = loaded.data.assignments
      .filter((a) => a.teacherId === teacherId)
      .map((a) => subjectName.get(a.subjectId) ?? a.subjectId);
    return [...new Set(subs)].join(", ");
  }

  return (
    <div className="page">
      <a className="back" href="/admin/details">
        ← Back
      </a>
      <h1>Manage Teachers</h1>

      <div style={{ margin: "10px 0" }}>
        <a className="btn" href="/admin/teachers/new">
          Add New Teacher
        </a>
      </div>

      <InviteBox
        available={available}
        invite={invite ? { secret: invite.secret, open: invite.open } : null}
        pendingCount={pendingCount}
      />

      {loaded.teachers.length === 0 ? (
        <p>No teachers found. Add one!</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Class teacher of</th>
              <th>Subjects</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loaded.teachers.map((t) => (
              <tr key={t.id}>
                <td>{t.id}</td>
                <td>{t.name}</td>
                <td>{t.classTeacherOf ? className.get(t.classTeacherOf) ?? t.classTeacherOf : ""}</td>
                <td>{subjectsShort(t.id)}</td>
                <td style={{ whiteSpace: "nowrap" }}>
                  <a className="btn secondary" href={`/admin/teachers/${t.id}`}>
                    Edit
                  </a>{" "}
                  <DeleteButton id={t.id} action={deleteTeacher} confirmText={`Delete teacher ${t.name}?`} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
