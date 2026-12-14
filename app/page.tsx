import Link from "next/link";

export default function Home() {
  return (
    <main className="page">
      <h1>ttgen</h1>
      <p>Timetable generator for schools.</p>
      <p style={{ margin: "16px 0" }}>
        <Link className="btn" href="/login">
          Admin sign-in
        </Link>
      </p>
      <p>Teachers: use the link your admin sent you.</p>
      <p>Viewing a timetable? Use the link from your school.</p>
    </main>
  );
}
