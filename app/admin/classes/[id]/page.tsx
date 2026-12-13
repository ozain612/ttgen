import { notFound } from "next/navigation";
import { loadAll } from "@/lib/data";
import ClassForm from "@/components/ClassForm";

export default async function EditClassPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const loaded = await loadAll();
  const cls = loaded.classes.find((c) => c.id === id);
  if (!cls) notFound();
  const links = loaded.data.links
    .filter((l) => l.classId === id)
    .map((l) => ({ subjectA: l.subjectA, subjectB: l.subjectB }));
  return <ClassForm isNew={false} initial={{ id: cls.id, name: cls.name, links }} subjects={loaded.subjects} />;
}
