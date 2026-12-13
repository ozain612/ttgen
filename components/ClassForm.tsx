"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveClass } from "@/app/actions";

interface Named {
  id: string;
  name: string;
}
interface Link {
  subjectA: string;
  subjectB: string;
}

export default function ClassForm({
  isNew,
  initial,
  subjects,
}: {
  isNew: boolean;
  initial: { id: string; name: string; links: Link[] };
  subjects: Named[];
}) {
  const router = useRouter();
  const [id, setId] = useState(initial.id);
  const [name, setName] = useState(initial.name);
  const [links, setLinks] = useState<Link[]>(initial.links);
  const [a, setA] = useState(subjects[0]?.id ?? "");
  const [b, setB] = useState(subjects[1]?.id ?? subjects[0]?.id ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const subjectName = (sid: string) => subjects.find((s) => s.id === sid)?.name ?? sid;

  function addLink() {
    if (!a || !b) return;
    if (a === b) {
      setError("A subject cannot be linked to itself.");
      return;
    }
    if (links.some((l) => (l.subjectA === a && l.subjectB === b) || (l.subjectA === b && l.subjectB === a))) return;
    setError("");
    setLinks([...links, { subjectA: a, subjectB: b }]);
  }

  async function save() {
    setBusy(true);
    setError("");
    const res = await saveClass({ id, name, links }, isNew);
    setBusy(false);
    if (res.ok) router.push("/admin/classes");
    else setError(res.error);
  }

  return (
    <div className="page">
      <a className="back" href="/admin/classes">
        ← Back
      </a>
      <h1>{isNew ? "Add New Class" : "Edit Class"}</h1>
      {error ? <p className="error">{error}</p> : null}

      <div className="form-row">
        <label>Class ID</label>
        <input type="text" value={id} onChange={(e) => setId(e.target.value)} readOnly={!isNew} />
      </div>
      <div className="form-row">
        <label>Class Name</label>
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} />
      </div>

      <h2>Linked Subjects</h2>
      <p className="muted">Linked subjects run in the same period.</p>
      <div className="form-row">
        <select value={a} onChange={(e) => setA(e.target.value)}>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>{" "}
        <select value={b} onChange={(e) => setB(e.target.value)}>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>{" "}
        <button type="button" onClick={addLink}>
          + Add Link
        </button>
      </div>
      {links.length > 0 ? (
        <ul>
          {links.map((l, i) => (
            <li key={i}>
              {subjectName(l.subjectA)} ↔ {subjectName(l.subjectB)}{" "}
              <button type="button" className="secondary" onClick={() => setLinks(links.filter((_, j) => j !== i))}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">No links.</p>
      )}

      <div style={{ marginTop: 20 }}>
        <button onClick={save} disabled={busy}>
          {busy ? "Saving…" : isNew ? "Save Class" : "Update Class"}
        </button>
      </div>
    </div>
  );
}
