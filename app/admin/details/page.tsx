export default function DetailsPage() {
  return (
    <div className="page">
      <a className="back" href="/">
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
    </div>
  );
}
