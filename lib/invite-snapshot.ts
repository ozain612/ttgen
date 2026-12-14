import type { LoadedData } from "./data";
import {
  getInvite,
  kvAvailable,
  saveInvite,
  type InviteState,
  type InviteTeacher,
} from "./kv";

function snapshotTeachers(current: LoadedData): InviteTeacher[] {
  const subjectName = new Map(current.subjects.map((s) => [s.id, s.name]));
  return current.teachers.map((t) => ({
    id: t.id,
    name: t.name,
    classTeacherOf: t.classTeacherOf,
    rows: current.data.assignments
      .filter((a) => a.teacherId === t.id)
      .map((a) => ({
        classId: a.classId,
        subjectId: a.subjectId,
        subjectName: subjectName.get(a.subjectId) ?? a.subjectId,
      })),
    availability: [...current.data.availability]
      .filter((k) => k.split("|")[0] === t.id)
      .map((k) => k.split("|").slice(1).join("|")),
  }));
}

export function buildInviteSnapshot(
  current: LoadedData,
  secret: string,
  open: boolean
): InviteState {
  return {
    secret,
    open,
    classes: current.classes,
    subjects: current.subjects,
    periods: current.data.periods.map((p) => ({ id: p.id })),
    fixed: current.data.fixedBlocks.map((b) => ({ day: b.day, periodId: b.periodId, name: b.name })),
    teachers: snapshotTeachers(current),
  };
}

/**
 * Rebuild the stored invite snapshot from current sheet data, keeping the existing
 * secret + open flag. No-op if there is no invite or Redis is not configured.
 * Returns the (refreshed) invite, or null.
 */
export async function refreshInviteSnapshot(
  current: LoadedData
): Promise<InviteState | null> {
  if (!kvAvailable()) return null;
  const invite = await getInvite(current.sheetId);
  if (!invite) return null;
  const next = buildInviteSnapshot(current, invite.secret, invite.open);
  await saveInvite(current.sheetId, next);
  return next;
}
