import { VIEW_MODES } from "@/lib/viewmodel";

export default function ViewMenuPage() {
  return (
    <div className="page">
      <a className="back" href="/admin">
        ← Back
      </a>
      <h1>View Timetables</h1>
      <div className="menu">
        {VIEW_MODES.map((m) => (
          <a key={m.slug} className="btn" href={`/admin/view/${m.slug}`}>
            {m.label}
          </a>
        ))}
      </div>
    </div>
  );
}
