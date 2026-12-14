"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveTeacher, createSubject } from "@/app/actions";
import AvailabilityGrid from "./AvailabilityGrid";

interface Named {
  id: string;
  name: string;
}
interface Row {
  classId: string;
  subjectId: string;
}
interface TeacherFormProps {
  isNew: boolean;
  initial: {
    id: string;
    name: string;
    classTeacherOf: string | null;
    rows: Row[];
    availability: string[];
  };
  classes: Named[];
  subjects: Named[];
  periods: { id: string }[];
  fixed: { day: string; periodId: string; name: string }[];
}

export default function TeacherForm({ isNew, initial, classes, subjects, periods, fixed }: TeacherFormProps) {
  const router = useRouter();
  const [id, setId] = useState(initial.id);
  const [name, setName] = useState(initial.name);
  const [isClassTeacher, setIsClassTeacher] = useState(!!initial.classTeacherOf);
  const [classTeacherOf, setClassTeacherOf] = useState(initial.classTeacherOf ?? "");
  const [rows, setRows] = useState<Row[]>(initial.rows);
  const [availability, setAvailability] = useState<string[]>(initial.availability);
  const [subjectList, setSubjectList] = useState<Named[]>(subjects);
  const [pickClass, setPickClass] = useState(classes[0]?.id ?? "");
  const [pickSubject, setPickSubject] = useState(subjects[0]?.id ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubjectPick(value: string) {
    if (value === "__other__") {
      const entered = prompt("New subject name:");
      if (!entered) return;
      const res = await createSubject(entered);
      if (!res.ok || !res.id) {
        setError(res.error ?? "Could not create subject.");
        return;
      }
      if (!subjectList.some((s) => s.id === res.id)) {
        setSubjectList([...subjectList, { id: res.id, name: entered.trim() }]);
      }
      setPickSubject(res.id);
      return;
    }
    setPickSubject(value);
  }

  function addRow() {
    if (!pickClass || !pickSubject) return;
    if (rows.some((r) => r.classId === pickClass && r.subjectId === pickSubject)) return;
    setRows([...rows, { classId: pickClass, subjectId: pickSubject }]);
  }

  function nameOf(id: string) {
    return classes.find((c) => c.id === id)?.name ?? id;
  }
  function subjectName(id: string) {
    return subjectList.find((s) => s.id === id)?.name ?? id;
  }

  async function save() {
    setBusy(true);
    setError("");
    const res = await saveTeacher(
      {
        id,
        name,
        classTeacherOf: isClassTeacher ? classTeacherOf || null : null,
        assignments: rows,
        availability,
      },
      isNew
    );
    setBusy(false);
    if (res.ok) router.push("/admin/teachers");
    else setError(res.error);
  }

  return (
    <div className="page">
      <a className="back" href="/admin/teachers">
        ← Back
      </a>
      <h1>{isNew ? "Add New Teacher" : "Edit Teacher"}</h1>
      {error ? <p className="error">{error}</p> : null}

      <div className="form-row">
        <label>Teacher ID</label>
        <input
          type="text"
          value={id}
          onChange={(e) => setId(e.target.value)}
          readOnly={!isNew}
        />
      </div>
      <div className="form-row">
        <label>Teacher Name</label>
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} />
      </div>

      <div className="form-row">
        <label>
          <input
            type="checkbox"
            checked={isClassTeacher}
            onChange={(e) => setIsClassTeacher(e.target.checked)}
          />{" "}
          Is Class Teacher?
        </label>
        {isClassTeacher && (
          <select value={classTeacherOf} onChange={(e) => setClassTeacherOf(e.target.value)}>
            <option value="">— choose class —</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}
      </div>

      <h2>Subject Assignments</h2>
      <div className="form-row">
        <select value={pickClass} onChange={(e) => setPickClass(e.target.value)}>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>{" "}
        <select value={pickSubject} onChange={(e) => onSubjectPick(e.target.value)}>
          {subjectList.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
          <option value="__other__">Other…</option>
        </select>{" "}
        <button type="button" onClick={addRow}>
          + Add
        </button>
      </div>
      {rows.length > 0 ? (
        <table>
          <thead>
            <tr>
              <th>Class</th>
              <th>Subject</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={`${r.classId}|${r.subjectId}`}>
                <td>{nameOf(r.classId)}</td>
                <td>{subjectName(r.subjectId)}</td>
                <td>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setRows(rows.filter((_, j) => j !== i))}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="muted">No subject assignments.</p>
      )}

      <h2>Weekly Availability</h2>
      <AvailabilityGrid periods={periods} value={availability} onChange={setAvailability} fixed={fixed} />

      <div style={{ marginTop: 20 }}>
        <button onClick={save} disabled={busy}>
          {busy ? "Saving…" : isNew ? "Save Teacher" : "Update Teacher"}
        </button>
      </div>
    </div>
  );
}
