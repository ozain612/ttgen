import { notFound } from "next/navigation";
import { loadAll } from "@/lib/data";
import TeacherForm from "@/components/TeacherForm";

export default async function EditTeacherPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const loaded = await loadAll();
  const teacher = loaded.teachers.find((t) => t.id === id);
  if (!teacher) notFound();

  const rows = loaded.data.assignments
    .filter((a) => a.teacherId === id)
    .map((a) => ({ classId: a.classId, subjectId: a.subjectId }));
  const availability = [...loaded.data.availability]
    .filter((k) => k.split("|")[0] === id)
    .map((k) => k.split("|").slice(1).join("|"));

  return (
    <TeacherForm
      isNew={false}
      initial={{
        id: teacher.id,
        name: teacher.name,
        classTeacherOf: teacher.classTeacherOf,
        rows,
        availability,
      }}
      classes={loaded.classes}
      subjects={loaded.subjects}
      periods={loaded.data.periods.map((p) => ({ id: p.id }))}
      fixed={loaded.data.fixedBlocks.map((b) => ({ day: b.day, periodId: b.periodId, name: b.name }))}
    />
  );
}
