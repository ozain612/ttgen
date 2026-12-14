import { loadAll } from "@/lib/data";
import SubstitutionPanel from "@/components/SubstitutionPanel";

export default async function SubstitutionsPage() {
  const loaded = await loadAll();
  return (
    <div className="page">
      <a className="back" href="/admin">
        ← Back
      </a>
      <h1>Manage Substitutions</h1>
      <SubstitutionPanel
        teachers={loaded.teachers.map((t) => ({ id: t.id, name: t.name }))}
        initialAbsent={loaded.absent}
      />
      <p style={{ marginTop: 24 }}>
        <a href="/admin/view/sub-class">View substituted timetables →</a>
      </p>
    </div>
  );
}
