import { notFound } from "next/navigation";
import { loadAll } from "@/lib/data";
import FixedPeriodForm from "@/components/FixedPeriodForm";

export default async function EditFixedPeriodPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const loaded = await loadAll();
  const blocks = loaded.data.fixedBlocks.filter((b) => b.id === id);
  if (blocks.length === 0) notFound();
  return (
    <FixedPeriodForm
      isNew={false}
      initial={{
        id,
        name: blocks[0].name,
        days: [...new Set(blocks.map((b) => b.day))],
        periodIds: [...new Set(blocks.map((b) => b.periodId))],
      }}
      periods={loaded.data.periods.map((p) => ({ id: p.id, start: p.start, end: p.end }))}
    />
  );
}
