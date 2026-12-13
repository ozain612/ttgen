import { loadAll } from "@/lib/data";
import { deleteClass } from "@/app/actions";
import DeleteButton from "@/components/DeleteButton";

export default async function ClassesPage() {
  const loaded = await loadAll();
  return (
    <div className="page">
      <a className="back" href="/admin/details">
        ← Back
      </a>
      <h1>Manage Classes</h1>
      <div style={{ margin: "10px 0" }}>
        <a className="btn" href="/admin/classes/new">
          Add New Class
        </a>
      </div>
      {loaded.classes.length === 0 ? (
        <p>No classes found. Add one!</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loaded.classes.map((c) => (
              <tr key={c.id}>
                <td>{c.id}</td>
                <td>{c.name}</td>
                <td style={{ whiteSpace: "nowrap" }}>
                  <a className="btn secondary" href={`/admin/classes/${c.id}`}>
                    Edit
                  </a>{" "}
                  <DeleteButton id={c.id} action={deleteClass} confirmText={`Delete class ${c.name}?`} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
