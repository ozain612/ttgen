import { notFound } from "next/navigation";
import DevInviteHarness from "@/components/DevInviteHarness";

export default function DevInvitePage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="page">
      <DevInviteHarness />
    </main>
  );
}
