import { loadAll } from "@/lib/data";
import TeacherForm from "@/components/TeacherForm";

export default async function NewTeacherPage() {
  const loaded = await loadAll();
  return (
    <TeacherForm
      isNew
      initial={{ id: "", name: "", classTeacherOf: null, rows: [], availability: [] }}
      classes={loaded.classes}
      subjects={loaded.subjects}
      periods={loaded.data.periods.map((p) => ({ id: p.id }))}
      fixed={loaded.data.fixedBlocks.map((b) => ({ day: b.day, periodId: b.periodId, name: b.name }))}
    />
  );
}
