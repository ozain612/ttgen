import { Suspense } from "react";
import Link from "next/link";
import { signOut } from "@/auth";
import { requireAdmin } from "@/lib/session";
import { getOrCreateSheet } from "@/lib/sheets";
import GenerateButton from "@/components/GenerateButton";

async function Dashboard({ email }: { email?: string | null }) {
  // First sign-in: create + seed the sheet in this account's Drive.
  // Later sign-ins: find and reuse the existing sheet (never a second one).
  await getOrCreateSheet();

  return (
    <>
      <div className="topbar">
        <h1>Timetable Management</h1>
        <div>
          <span className="muted">{email}</span>{" "}
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/login" });
            }}
            style={{ display: "inline" }}
          >
            <button className="secondary" type="submit">
              Sign out
            </button>
          </form>
        </div>
      </div>

      <div className="menu">
        <Link className="btn" href="/admin/details">
          1. Update Details
        </Link>
        <GenerateButton />
        <Link className="btn" href="/admin/view">
          3. View Timetables
        </Link>
        <Link className="btn" href="/admin/substitutions">
          4. Manage Substitutions
        </Link>
        <Link className="btn" href="/admin/share">
          5. Share
        </Link>
      </div>
    </>
  );
}

export default async function AdminHome() {
  const session = await requireAdmin();

  return (
    <main className="page">
      <Suspense
        fallback={
          <>
            <h1>ttgen</h1>
            <p>Setting up your timetable…</p>
          </>
        }
      >
        <Dashboard email={session.user?.email} />
      </Suspense>
    </main>
  );
}
