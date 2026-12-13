import PeriodForm from "@/components/PeriodForm";

export default function NewPeriodPage() {
  return <PeriodForm isNew initial={{ id: "", start: "", end: "", fixedDay: null }} />;
}
