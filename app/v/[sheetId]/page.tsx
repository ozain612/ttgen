import { loadPublic } from "@/lib/data";
import { VIEW_MODES } from "@/lib/viewmodel";

export default async function ViewerHome({ params }: { params: Promise<{ sheetId: string }> }) {
  const { sheetId } = await params;
  let available = true;
  try {
    await loadPublic(sheetId);
  } catch {
    available = false;
  }

  if (!available) {
    return (
      <main className="page">
        <h1>Timetables</h1>
        <p>Timetables are not available right now.</p>
      </main>
    );
  }

  return (
    <main className="page">
      <h1>Timetables</h1>
      <div className="menu">
        {VIEW_MODES.map((m) => (
          <a key={m.slug} className="btn" href={`/v/${sheetId}/${m.slug}`}>
            {m.label}
          </a>
        ))}
      </div>
      <p className="muted" style={{ marginTop: 24 }}>
        Request a change: contact admin.
      </p>
    </main>
  );
}
