import LoadDefaultsButton from "@/components/LoadDefaultsButton";

export default function DetailsPage() {
  return (
    <div className="page">
      <a className="back" href="/admin">
        ← Back
      </a>
      <h1>Update Details</h1>
      <div className="menu">
        <a className="btn" href="/admin/teachers">
          Manage Teachers
        </a>
        <a className="btn" href="/admin/classes">
          Manage Classes
        </a>
        <a className="btn" href="/admin/periods">
          Manage Class Timings
        </a>
      </div>

      <h2>Default data</h2>
      <p className="muted">
        Adds the built-in classes (1A–12D), periods (P1–P8) and fixed periods (CCA) that are
        missing. It never overwrites or deletes existing rows.
      </p>
      <LoadDefaultsButton />
    </div>
  );
}
