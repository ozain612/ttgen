"use server";

import { revalidatePath } from "next/cache";
import {
  loadAll,
  writeTab,
  subjectIdFromName,
  nextTeacherId,
  type LoadedData,
} from "@/lib/data";
import {
  addPending,
  getInvite,
  getSheetIdForSecret,
  kvAvailable,
  listPending,
  newSecret,
  revokeInvite,
  saveInvite,
  savePending,
  type InviteState,
  type InviteTeacher,
  type PendingRow,
  type PendingSubmission,
} from "@/lib/kv";
import { randomUUID } from "crypto";

const H = {
  Teachers: ["id", "name", "class_teacher_of"],
  Subjects: ["id", "name"],
  Assignments: ["teacher_id", "class_id", "subject_id"],
  Availability: ["teacher_id", "day", "period_id"],
};

export interface InvitePayload {
  name: string;
  classTeacherOf: string | null;
  rows: PendingRow[];
  availability: string[];
}

function snapshotTeachers(current: LoadedData): InviteTeacher[] {
  const subjectName = new Map(current.subjects.map((s) => [s.id, s.name]));
  return current.teachers.map((t) => ({
    id: t.id,
    name: t.name,
    classTeacherOf: t.classTeacherOf,
    rows: current.data.assignments
      .filter((a) => a.teacherId === t.id)
      .map((a) => ({ classId: a.classId, subjectId: a.subjectId, subjectName: subjectName.get(a.subjectId) ?? a.subjectId })),
    availability: [...current.data.availability]
      .filter((k) => k.split("|")[0] === t.id)
      .map((k) => k.split("|").slice(1).join("|")),
  }));
}

function snapshot(current: LoadedData, secret: string, open: boolean): InviteState {
  return {
    secret,
    open,
    classes: current.classes,
    subjects: current.subjects,
    periods: current.data.periods.map((p) => ({ id: p.id })),
    teachers: snapshotTeachers(current),
  };
}

/* ------------------------------ admin: invite link ------------------------------ */

export async function createInvite(regenerate: boolean): Promise<{ ok: boolean; secret?: string; error?: string }> {
  if (!kvAvailable()) return { ok: false, error: "Teacher invites need Redis (see checkpoint.md)." };
  const current = await loadAll(true);
  const existing = await getInvite(current.sheetId);
  const secret = regenerate || !existing ? newSecret() : existing.secret;
  await saveInvite(current.sheetId, snapshot(current, secret, existing?.open ?? true));
  revalidatePath("/admin/teachers");
  return { ok: true, secret };
}

export async function setInviteOpen(open: boolean): Promise<{ ok: boolean; error?: string }> {
  if (!kvAvailable()) return { ok: false, error: "Teacher invites need Redis." };
  const current = await loadAll(true);
  const existing = await getInvite(current.sheetId);
  if (!existing) return { ok: false, error: "Create the invite link first." };
  await saveInvite(current.sheetId, { ...existing, open });
  revalidatePath("/admin/teachers");
  return { ok: true };
}

export async function revokeInviteLink(): Promise<{ ok: boolean; error?: string }> {
  if (!kvAvailable()) return { ok: false, error: "Teacher invites need Redis." };
  const current = await loadAll(true);
  await revokeInvite(current.sheetId);
  revalidatePath("/admin/teachers");
  return { ok: true };
}

/* ------------------------------ public: submit ------------------------------ */

export async function submitInvite(
  secret: string,
  payload: InvitePayload,
  targetTeacherId: string | null
): Promise<{ ok: boolean; error?: string }> {
  if (!payload.name.trim()) return { ok: false, error: "Name is required." };
  if (payload.rows.length === 0) return { ok: false, error: "Add at least one class + subject." };
  const sheetId = await getSheetIdForSecret(secret);
  if (!sheetId) return { ok: false, error: "This link is not valid." };
  const invite = await getInvite(sheetId);
  if (!invite) return { ok: false, error: "This link is not valid." };
  if (!invite.open) return { ok: false, error: "Submissions are currently closed." };

  let original: PendingSubmission["original"] = null;
  if (targetTeacherId) {
    const t = invite.teachers.find((x) => x.id === targetTeacherId);
    if (t) {
      original = {
        name: t.name,
        classTeacherOf: t.classTeacherOf,
        rows: t.rows,
        availability: t.availability,
      };
    }
  }

  const sub: PendingSubmission = {
    id: randomUUID(),
    type: targetTeacherId ? "change" : "new",
    targetTeacherId: targetTeacherId ?? null,
    name: payload.name.trim(),
    classTeacherOf: payload.classTeacherOf,
    rows: payload.rows,
    availability: payload.availability,
    createdAt: new Date().toISOString(),
    original,
  };
  await addPending(sheetId, sub);
  return { ok: true };
}

/* ------------------------------ admin: pending ------------------------------ */

export async function listPendingForAdmin(): Promise<PendingSubmission[]> {
  const current = await loadAll();
  if (!kvAvailable()) return [];
  return listPending(current.sheetId);
}

export async function updatePending(id: string, payload: InvitePayload): Promise<{ ok: boolean; error?: string }> {
  const current = await loadAll();
  const list = await listPending(current.sheetId);
  const idx = list.findIndex((p) => p.id === id);
  if (idx < 0) return { ok: false, error: "Submission not found." };
  list[idx] = { ...list[idx], name: payload.name, classTeacherOf: payload.classTeacherOf, rows: payload.rows, availability: payload.availability };
  await savePending(current.sheetId, list);
  revalidatePath("/admin/teachers/pending");
  return { ok: true };
}

export async function rejectSubmission(id: string): Promise<{ ok: boolean; error?: string }> {
  const current = await loadAll();
  const list = await listPending(current.sheetId);
  await savePending(current.sheetId, list.filter((p) => p.id !== id));
  revalidatePath("/admin/teachers/pending");
  revalidatePath("/admin/teachers");
  return { ok: true };
}

export async function approveSubmissions(ids: string[]): Promise<{ ok: boolean; error?: string; approved?: number }> {
  const current = await loadAll(true);
  const sheetId = current.sheetId;
  const pending = await listPending(sheetId);
  const targets = pending.filter((p) => ids.includes(p.id));
  if (targets.length === 0) return { ok: false, error: "Nothing to approve." };

  const teachers = current.teachers.map((t) => ({ ...t }));
  let assignments = current.data.assignments.map((a) => ({ ...a }));
  const subjects = current.subjects.map((s) => ({ ...s }));
  const availability = new Set(current.data.availability);

  const ensureSubject = (row: PendingRow): string => {
    if (subjects.some((s) => s.id === row.subjectId)) return row.subjectId;
    const id = row.subjectId || subjectIdFromName(row.subjectName || row.subjectId);
    if (!subjects.some((s) => s.id === id)) subjects.push({ id, name: row.subjectName || id });
    return id;
  };

  for (const sub of targets) {
    const resolvedRows = sub.rows.map((r) => ({ ...r, subjectId: ensureSubject(r) }));
    let teacherId: string;
    const existing = sub.targetTeacherId ? teachers.find((t) => t.id === sub.targetTeacherId) : undefined;

    if (existing) {
      teacherId = existing.id;
      existing.name = sub.name;
      existing.classTeacherOf = sub.classTeacherOf;
    } else {
      teacherId = nextTeacherId(teachers.map((t) => t.id));
      teachers.push({ id: teacherId, name: sub.name, classTeacherOf: sub.classTeacherOf });
    }

    if (sub.classTeacherOf) {
      for (const t of teachers) {
        if (t.id !== teacherId && t.classTeacherOf === sub.classTeacherOf) t.classTeacherOf = null;
      }
    }

    assignments = assignments.filter((a) => a.teacherId !== teacherId);
    for (const r of resolvedRows) assignments.push({ teacherId, classId: r.classId, subjectId: r.subjectId });

    for (const k of [...availability]) if (k.split("|")[0] === teacherId) availability.delete(k);
    for (const k of sub.availability) {
      const [day, periodId] = k.split("|");
      if (day && periodId) availability.add(`${teacherId}|${day}|${periodId}`);
    }
  }

  await writeTab("Teachers", [H.Teachers, ...teachers.map((t) => [t.id, t.name, t.classTeacherOf ?? ""])]);
  await writeTab("Assignments", [H.Assignments, ...assignments.map((a) => [a.teacherId, a.classId, a.subjectId])]);
  await writeTab("Availability", [H.Availability, ...[...availability].map((k) => k.split("|"))]);
  await writeTab("Subjects", [H.Subjects, ...subjects.map((s) => [s.id, s.name])]);

  await savePending(sheetId, pending.filter((p) => !ids.includes(p.id)));

  const refreshed = await loadAll(true);
  const invite = await getInvite(sheetId);
  if (invite) await saveInvite(sheetId, snapshot(refreshed, invite.secret, invite.open));

  revalidatePath("/admin/teachers/pending");
  revalidatePath("/admin/teachers");
  return { ok: true, approved: targets.length };
}

export async function approveAll(): Promise<{ ok: boolean; error?: string; approved?: number }> {
  const current = await loadAll();
  if (!kvAvailable()) return { ok: false, error: "Teacher invites need Redis." };
  const pending = await listPending(current.sheetId);
  if (pending.length === 0) return { ok: true, approved: 0 };
  return approveSubmissions(pending.map((p) => p.id));
}
