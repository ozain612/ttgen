import { loadAll } from "@/lib/data";
import { DAYS } from "@/lib/types";
import { deletePeriod, deleteFixedPeriod } from "@/app/actions";
import DeleteButton from "@/components/DeleteButton";

export default async function PeriodsPage() {
  const loaded = await loadAll();
  const periodById = new Map(loaded.data.periods.map((p) => [p.id, p]));

  const groups = new Map<string, { id: string; name: string; days: Set<string>; periodIds: Set<string> }>();
  for (const b of loaded.data.fixedBlocks) {
    const g = groups.get(b.id) ?? { id: b.id, name: b.name, days: new Set<string>(), periodIds: new Set<string>() };
    g.days.add(b.day);
    g.periodIds.add(b.periodId);
    groups.set(b.id, g);
  }
  const dayOrder = (d: string) => DAYS.indexOf(d as (typeof DAYS)[number]);
  const periodOrder = new Map(loaded.data.periods.map((p, i) => [p.id, i]));
  const timeOf = (ids: string[]) => {
    const ps = ids
      .map((id) => periodById.get(id))
      .filter((p): p is NonNullable<typeof p> => !!p)
      .sort((a, b) => (a.start || "99:99").localeCompare(b.start || "99:99"));
    if (ps.length === 0) return "";
    const first = ps[0];
    const last = ps[ps.length - 1];
    return `${first.start || "?"}–${last.end || "?"}`;
  };

  return (
    <div className="page">
      <a className="back" href="/admin/details">
        ← Back
      </a>
      <h1>Manage Class Timings</h1>

      <h2>Fixed periods</h2>
      <p className="muted">
        Named blocks (e.g. CCA) placed for every class on the chosen days and periods.
      </p>
      <div style={{ margin: "10px 0" }}>
        <a className="btn" href="/admin/periods/fixed/new">
          Add New Fixed Period
        </a>
      </div>
      {groups.size === 0 ? (
        <p>No fixed periods found.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Days</th>
              <th>Periods</th>
              <th>Time</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {[...groups.values()].map((g) => {
              const days = [...g.days].sort((a, b) => dayOrder(a) - dayOrder(b));
              const ids = [...g.periodIds].sort((a, b) => (periodOrder.get(a) ?? 99) - (periodOrder.get(b) ?? 99));
              return (
                <tr key={g.id}>
                  <td>{g.name}</td>
                  <td>{days.join(", ")}</td>
                  <td>{ids.join(", ")}</td>
                  <td>{timeOf(ids)}</td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    <a className="btn secondary" href={`/admin/periods/fixed/${g.id}`}>
                      Edit
                    </a>{" "}
                    <DeleteButton
                      id={g.id}
                      action={deleteFixedPeriod}
                      confirmText={`Delete fixed period ${g.name}?`}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <h2>Periods</h2>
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
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loaded.data.periods.map((p) => (
              <tr key={p.id}>
                <td>{p.id}</td>
                <td>{p.start || p.end ? `${p.start}–${p.end}` : ""}</td>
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
