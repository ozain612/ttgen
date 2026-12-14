"use server";

import { revalidatePath } from "next/cache";
import {
  loadAll,
  writeTab,
  writeSubstitution,
  subjectIdFromName,
  type LoadedData,
} from "@/lib/data";
import { runSubstitution } from "@/lib/substitution";
import { DAYS, FixedBlock, fixedSubjectId } from "@/lib/types";
import { DEFAULT_CLASSES, DEFAULT_FIXED_PERIODS, DEFAULT_PERIODS } from "@/lib/defaults";
import { refreshInviteSnapshot } from "@/lib/invite-snapshot";

export type ActionResult = { ok: true } | { ok: false; error: string };

/** Rebuild the KV invite snapshot from current sheet data (no-op if no invite/Redis). */
async function refreshInvite() {
  await refreshInviteSnapshot(await loadAll(true));
}

const H = {
  Teachers: ["id", "name", "class_teacher_of"],
  Classes: ["id", "name"],
  Subjects: ["id", "name"],
  Assignments: ["teacher_id", "class_id", "subject_id"],
  ClassLinks: ["class_id", "subject_a", "subject_b"],
  Periods: ["id", "start", "end", "fixed_day"],
  FixedPeriods: ["id", "name", "day", "period_id"],
  Availability: ["teacher_id", "day", "period_id"],
};

async function writeTeachersAndAssignments(
  current: LoadedData,
  teachers: LoadedData["teachers"],
  assignments: LoadedData["data"]["assignments"],
  availability: Set<string>
) {
  await writeTab("Teachers", [H.Teachers, ...teachers.map((t) => [t.id, t.name, t.classTeacherOf ?? ""])]);
  await writeTab("Assignments", [
    H.Assignments,
    ...assignments.map((a) => [a.teacherId, a.classId, a.subjectId]),
  ]);
  await writeTab("Availability", [
    H.Availability,
    ...[...availability].map((k) => k.split("|")),
  ]);
}

/* ------------------------------- subjects ------------------------------- */

export async function createSubject(name: string): Promise<{ ok: boolean; id?: string; error?: string }> {
  const clean = name.trim();
  if (!clean) return { ok: false, error: "Subject name is required." };
  const current = await loadAll(true);
  const id = subjectIdFromName(clean);
  const existing = current.subjects.find((s) => s.id === id || s.name.toLowerCase() === clean.toLowerCase());
  if (existing) return { ok: true, id: existing.id };
  await writeTab("Subjects", [H.Subjects, ...current.subjects.map((s) => [s.id, s.name]), [id, clean]]);
  await refreshInvite();
  revalidatePath("/admin/teachers");
  return { ok: true, id };
}

/* ------------------------------- teachers ------------------------------- */

export interface TeacherInput {
  id: string;
  name: string;
  classTeacherOf: string | null;
  assignments: { classId: string; subjectId: string }[];
  availability: string[];
}

export async function saveTeacher(input: TeacherInput, isNew: boolean): Promise<ActionResult> {
  const id = input.id.trim();
  const name = input.name.trim();
  if (!id) return { ok: false, error: "Teacher ID is required." };
  if (!name) return { ok: false, error: "Teacher name is required." };

  const current = await loadAll(true);
  if (isNew && current.teachers.some((t) => t.id === id)) {
    return { ok: false, error: `Teacher ID ${id} already exists.` };
  }
  if (!isNew && !current.teachers.some((t) => t.id === id)) {
    return { ok: false, error: `Teacher ${id} not found.` };
  }

  let teachers = current.teachers.map((t) => ({ ...t }));
  const classTeacherOf = input.classTeacherOf || null;
  if (classTeacherOf) {
    teachers = teachers.map((t) =>
      t.classTeacherOf === classTeacherOf && t.id !== id ? { ...t, classTeacherOf: null } : t
    );
  }
  const idx = teachers.findIndex((t) => t.id === id);
  if (idx >= 0) teachers[idx] = { id, name, classTeacherOf };
  else teachers.push({ id, name, classTeacherOf });

  const assignments = current.data.assignments.filter((a) => a.teacherId !== id);
  for (const a of input.assignments) {
    if (a.classId && a.subjectId) assignments.push({ teacherId: id, classId: a.classId, subjectId: a.subjectId });
  }

  const availability = new Set(current.data.availability);
  for (const k of [...availability]) {
    if (k.split("|")[0] === id) availability.delete(k);
  }
  for (const k of input.availability) {
    const [day, periodId] = k.split("|");
    if ((DAYS as readonly string[]).includes(day) && periodId) availability.add(`${id}|${day}|${periodId}`);
  }

  await writeTeachersAndAssignments(current, teachers, assignments, availability);
  await refreshInvite();
  revalidatePath("/admin/teachers");
  return { ok: true };
}

export async function deleteTeacher(id: string): Promise<ActionResult> {
  const current = await loadAll(true);
  const teachers = current.teachers.filter((t) => t.id !== id);
  const assignments = current.data.assignments.filter((a) => a.teacherId !== id);
  const availability = new Set(
    [...current.data.availability].filter((k) => k.split("|")[0] !== id)
  );
  await writeTeachersAndAssignments(current, teachers, assignments, availability);
  await refreshInvite();
  revalidatePath("/admin/teachers");
  return { ok: true };
}

/* ------------------------------- classes ------------------------------- */

export async function saveClass(
  input: { id: string; name: string; links: { subjectA: string; subjectB: string }[] },
  isNew: boolean
): Promise<ActionResult> {
  const id = input.id.trim();
  const name = input.name.trim();
  if (!id) return { ok: false, error: "Class ID is required." };
  if (!name) return { ok: false, error: "Class name is required." };

  const current = await loadAll(true);
  if (isNew && current.classes.some((c) => c.id === id)) {
    return { ok: false, error: `Class ID ${id} already exists.` };
  }

  const classes = current.classes.map((c) => ({ ...c }));
  const idx = classes.findIndex((c) => c.id === id);
  if (idx >= 0) classes[idx] = { id, name };
  else classes.push({ id, name });

  const links = current.data.links.filter((l) => l.classId !== id);
  for (const l of input.links) {
    if (!l.subjectA || !l.subjectB) continue;
    if (l.subjectA === l.subjectB) return { ok: false, error: "A subject cannot be linked to itself." };
    links.push({ classId: id, subjectA: l.subjectA, subjectB: l.subjectB });
  }

  await writeTab("Classes", [H.Classes, ...classes.map((c) => [c.id, c.name])]);
  await writeTab("ClassLinks", [
    H.ClassLinks,
    ...links.map((l) => [l.classId, l.subjectA, l.subjectB]),
  ]);
  await refreshInvite();
  revalidatePath("/admin/classes");
  return { ok: true };
}

export async function deleteClass(id: string): Promise<ActionResult> {
  const current = await loadAll(true);
  const classes = current.classes.filter((c) => c.id !== id);
  const links = current.data.links.filter((l) => l.classId !== id);
  const assignments = current.data.assignments.filter((a) => a.classId !== id);
  await writeTab("Classes", [H.Classes, ...classes.map((c) => [c.id, c.name])]);
  await writeTab("ClassLinks", [H.ClassLinks, ...links.map((l) => [l.classId, l.subjectA, l.subjectB])]);
  await writeTab("Assignments", [
    H.Assignments,
    ...assignments.map((a) => [a.teacherId, a.classId, a.subjectId]),
  ]);
  await refreshInvite();
  revalidatePath("/admin/classes");
  return { ok: true };
}

/* ------------------------------- periods ------------------------------- */

export async function savePeriod(
  input: { id: string; start: string; end: string },
  isNew: boolean
): Promise<ActionResult> {
  const id = input.id.trim();
  if (!id) return { ok: false, error: "Period ID is required." };

  const current = await loadAll(true);
  if (isNew && current.data.periods.some((p) => p.id === id)) {
    return { ok: false, error: `Period ID ${id} already exists.` };
  }

  const periods = current.data.periods.map((p) => ({ ...p }));
  const rec = { id, start: input.start.trim(), end: input.end.trim(), fixedDay: null };
  const idx = periods.findIndex((p) => p.id === id);
  if (idx >= 0) periods[idx] = rec;
  else periods.push(rec);
  periods.sort((a, b) => (a.start || "99:99").localeCompare(b.start || "99:99"));

  await writeTab("Periods", [
    H.Periods,
    ...periods.map((p) => [p.id, p.start, p.end, ""]),
  ]);
  await refreshInvite();
  revalidatePath("/admin/periods");
  return { ok: true };
}

export async function deletePeriod(id: string): Promise<ActionResult> {
  const current = await loadAll(true);
  const periods = current.data.periods.filter((p) => p.id !== id);
  const availability = new Set(
    [...current.data.availability].filter((k) => k.split("|")[2] !== id)
  );
  await writeTab("Periods", [H.Periods, ...periods.map((p) => [p.id, p.start, p.end, ""])]);
  await writeTab("Availability", [H.Availability, ...[...availability].map((k) => k.split("|"))]);
  await refreshInvite();
  revalidatePath("/admin/periods");
  return { ok: true };
}

/* ---------------------------- fixed periods ---------------------------- */

function fixedRows(blocks: FixedBlock[]): string[][] {
  return [
    H.FixedPeriods,
    ...blocks.map((b) => [b.id, b.name, b.day, b.periodId]),
  ];
}

export async function saveFixedPeriod(
  input: { id: string; name: string; days: string[]; periodIds: string[] },
  isNew: boolean
): Promise<ActionResult> {
  const name = input.name.trim().replace(/\s+/g, " ");
  if (!name) return { ok: false, error: "Name is required." };
  const days = [...new Set(input.days)].filter((d) =>
    (DAYS as readonly string[]).includes(d)
  );
  const periodIds = [...new Set(input.periodIds)];
  if (days.length === 0) return { ok: false, error: "Pick at least one day." };
  if (periodIds.length === 0) return { ok: false, error: "Pick at least one period." };

  const current = await loadAll(true);
  const validPeriods = new Set(current.data.periods.map((p) => p.id));
  if (periodIds.some((p) => !validPeriods.has(p))) {
    return { ok: false, error: "Unknown period." };
  }

  const id = isNew ? subjectIdFromName(name) : input.id.trim();
  if (!id) return { ok: false, error: "Name is required." };
  if (isNew && current.data.fixedBlocks.some((b) => b.id === id)) {
    return { ok: false, error: `A fixed period named ${name} already exists.` };
  }

  const blocks = current.data.fixedBlocks.filter((b) => b.id !== id);
  for (const day of days as FixedBlock["day"][])
    for (const periodId of periodIds)
      blocks.push({ id, name, subjectId: fixedSubjectId(name), day, periodId });

  await writeTab("FixedPeriods", fixedRows(blocks));
  revalidatePath("/admin/periods");
  return { ok: true };
}

export async function deleteFixedPeriod(id: string): Promise<ActionResult> {
  const current = await loadAll(true);
  const blocks = current.data.fixedBlocks.filter((b) => b.id !== id);
  await writeTab("FixedPeriods", fixedRows(blocks));
  revalidatePath("/admin/periods");
  return { ok: true };
}

/* ------------------------------- defaults ------------------------------- */

/**
 * Add the built-in classes (1A..12D), periods (P1..P8) and fixed periods (CCA) that are
 * missing. Idempotent: existing rows are kept as-is; nothing is overwritten or deleted.
 */
export async function loadDefaults(): Promise<
  | { ok: true; addedClasses: number; addedPeriods: number; addedFixed: number }
  | { ok: false; error: string }
> {
  const current = await loadAll(true);

  const haveClasses = new Set(current.classes.map((c) => c.id));
  const addClasses = DEFAULT_CLASSES.filter((c) => !haveClasses.has(c.id));

  const havePeriods = new Set(current.data.periods.map((p) => p.id));
  const addPeriods = DEFAULT_PERIODS.filter((p) => !havePeriods.has(p.id));

  const haveFixed = new Set(
    current.data.fixedBlocks.map((b) => `${b.id}|${b.day}|${b.periodId}`)
  );
  const addFixed = DEFAULT_FIXED_PERIODS.filter(
    (f) => !haveFixed.has(`${f.id}|${f.day}|${f.periodId}`)
  );

  if (addClasses.length) {
    await writeTab("Classes", [
      H.Classes,
      ...current.classes.map((c) => [c.id, c.name]),
      ...addClasses.map((c) => [c.id, c.name]),
    ]);
  }

  if (addPeriods.length) {
    const rows = [
      ...current.data.periods.map((p) => [p.id, p.start, p.end, ""]),
      ...addPeriods.map((p) => [p.id, p.start, p.end, ""]),
    ];
    rows.sort((a, b) => String(a[1] || "99:99").localeCompare(String(b[1] || "99:99")));
    await writeTab("Periods", [H.Periods, ...rows]);
  }

  if (addFixed.length) {
    await writeTab("FixedPeriods", [
      H.FixedPeriods,
      ...current.data.fixedBlocks.map((b) => [b.id, b.name, b.day, b.periodId]),
      ...addFixed.map((f) => [f.id, f.name, f.day, f.periodId]),
    ]);
  }

  if (addClasses.length || addPeriods.length || addFixed.length) await refreshInvite();

  revalidatePath("/admin/details");
  revalidatePath("/admin/classes");
  revalidatePath("/admin/periods");
  return {
    ok: true,
    addedClasses: addClasses.length,
    addedPeriods: addPeriods.length,
    addedFixed: addFixed.length,
  };
}

/* ------------------------------- absent list + substitution ------------------------------- */

const AbsentHeader = ["teacher_id"];

export async function addAbsent(teacherId: string): Promise<ActionResult> {
  if (!teacherId) return { ok: false, error: "Pick a teacher." };
  const current = await loadAll(true);
  if (!current.teachers.some((t) => t.id === teacherId)) {
    return { ok: false, error: "Unknown teacher." };
  }
  const absent = [...new Set([...current.absent, teacherId])];
  await writeTab("AbsentList", [AbsentHeader, ...absent.map((id) => [id])]);
  revalidatePath("/admin/substitutions");
  return { ok: true };
}

export async function deleteAbsent(teacherId: string): Promise<ActionResult> {
  const current = await loadAll(true);
  const absent = current.absent.filter((id) => id !== teacherId);
  await writeTab("AbsentList", [AbsentHeader, ...absent.map((id) => [id])]);
  revalidatePath("/admin/substitutions");
  return { ok: true };
}

export async function generateSubstitution(): Promise<
  { ok: true; proxies: number; studies: number; changes: number } | { ok: false; error: string }
> {
  const current = await loadAll(true);
  if (current.master.length === 0) {
    return { ok: false, error: "Generate the master timetable first." };
  }
  if (current.absent.length === 0) {
    return { ok: false, error: "Add at least one absent teacher." };
  }
  const result = runSubstitution(current.master, current.absent, current.data);
  await writeSubstitution(result.entries, result.changes, current.absent);
  revalidatePath("/admin/substitutions");
  revalidatePath("/admin/view");
  return { ok: true, proxies: result.proxies, studies: result.studies, changes: result.changes.length };
}
