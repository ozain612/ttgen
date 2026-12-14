import { loadAll } from "@/lib/data";
import FixedPeriodForm from "@/components/FixedPeriodForm";

export default async function NewFixedPeriodPage() {
  const loaded = await loadAll();
  return (
    <FixedPeriodForm
      isNew
      initial={{ id: "", name: "", days: [], periodIds: [] }}
      periods={loaded.data.periods.map((p) => ({ id: p.id, start: p.start, end: p.end }))}
    />
  );
}
