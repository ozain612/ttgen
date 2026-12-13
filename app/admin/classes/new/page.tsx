import { loadAll } from "@/lib/data";
import ClassForm from "@/components/ClassForm";

export default async function NewClassPage() {
  const loaded = await loadAll();
  return <ClassForm isNew initial={{ id: "", name: "", links: [] }} subjects={loaded.subjects} />;
}
