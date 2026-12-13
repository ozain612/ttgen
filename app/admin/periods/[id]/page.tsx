import { notFound } from "next/navigation";
import { loadAll } from "@/lib/data";
import PeriodForm from "@/components/PeriodForm";

export default async function EditPeriodPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const loaded = await loadAll();
  const p = loaded.data.periods.find((x) => x.id === id);
  if (!p) notFound();
  return <PeriodForm isNew={false} initial={{ id: p.id, start: p.start, end: p.end, fixedDay: p.fixedDay }} />;
}
