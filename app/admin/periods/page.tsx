import { loadAll } from "@/lib/data";
import { deletePeriod } from "@/app/actions";
import DeleteButton from "@/components/DeleteButton";

export default async function PeriodsPage() {
  const loaded = await loadAll();
  return (
    <div className="page">
      <a className="back" href="/admin/details">
        ← Back
      </a>
      <h1>Manage Class Timings</h1>
      <div style={{ margin: "10px 0" }}>
        <a className="btn" href="/admin/periods/new">
          Add New Period
        </a>
      </div>
      {loaded.data.periods.length === 0 ? (
        <p>No periods found. Add one!</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Period ID</th>
              <th>Time</th>
              <th>Fixed</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loaded.data.periods.map((p) => (
              <tr key={p.id}>
                <td>{p.id}</td>
                <td>{p.start || p.end ? `${p.start}–${p.end}` : ""}</td>
                <td>{p.fixedDay ? `Yes (${p.fixedDay})` : "No"}</td>
                <td style={{ whiteSpace: "nowrap" }}>
                  <a className="btn secondary" href={`/admin/periods/${p.id}`}>
                    Edit
                  </a>{" "}
                  <DeleteButton id={p.id} action={deletePeriod} confirmText={`Delete period ${p.id}?`} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
