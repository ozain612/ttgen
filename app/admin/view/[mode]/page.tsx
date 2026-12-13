import { notFound } from "next/navigation";
import { loadAll } from "@/lib/data";
import { buildModeView, isViewMode } from "@/lib/viewmodel";
import TimetableView from "@/components/TimetableView";

export default async function ViewModePage({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params;
  if (!isViewMode(mode)) notFound();

  const loaded = await loadAll();
  const view = buildModeView(loaded, mode);
  const isSub = mode.startsWith("sub-");

  const emptyMessage = isSub
    ? loaded.master.length === 0
      ? "No master timetable generated yet."
      : "No substitutions generated."
    : "Nothing to show yet. Add data and generate a timetable.";

  return (
    <div className="page">
      <a className="back" href="/admin/view">
        ← Back
      </a>
      <h1>View Timetable</h1>
      <TimetableView
        options={view.options}
        grids={view.grids}
        baseName={`ttgen-${mode}`}
        emptyMessage={emptyMessage}
      />
    </div>
  );
}
