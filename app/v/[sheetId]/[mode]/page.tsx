import { notFound } from "next/navigation";
import { loadPublic } from "@/lib/data";
import { buildModeView, isViewMode } from "@/lib/viewmodel";
import TimetableView from "@/components/TimetableView";

export default async function ViewerMode({
  params,
}: {
  params: Promise<{ sheetId: string; mode: string }>;
}) {
  const { sheetId, mode } = await params;
  if (!isViewMode(mode)) notFound();

  let loaded;
  try {
    loaded = await loadPublic(sheetId);
  } catch {
    return (
      <main className="page">
        <h1>Timetables</h1>
        <p>Timetables are not available right now.</p>
      </main>
    );
  }

  const view = buildModeView(loaded, mode);
  const isSub = mode.startsWith("sub-");

  return (
    <main className="page">
      <a className="back" href={`/v/${sheetId}`}>
        ← Back
      </a>
      <h1>Timetable</h1>
      <TimetableView
        options={view.options}
        grids={view.grids}
        baseName={`timetable-${mode}`}
        emptyMessage={isSub ? "No substitutions generated." : "Nothing to show yet."}
      />
      <p className="muted" style={{ marginTop: 24 }}>
        Request a change: contact admin.
      </p>
    </main>
  );
}
