import Link from "next/link";
import { signOut } from "@/auth";
import { requireAdmin } from "@/lib/session";
import GenerateButton from "@/components/GenerateButton";

export default async function Home() {
  const session = await requireAdmin();

  return (
    <main className="page">
      <div className="topbar">
        <h1>Timetable Management</h1>
        <div>
          <span className="muted">{session.user?.email}</span>{" "}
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
    </main>
  );
}
