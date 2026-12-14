import { DAYS, Entry, S_PROXY, S_STUDY, SchoolData, makeRng, slotKey } from "./types";

export interface Change {
  classId: string;
  day: string;
  periodId: string;
  absentTeacherId: string;
  originalSubjectId: string;
  newTeacherId: string | null;
  newSubjectId: string;
  kind: "same-class-teacher" | "proxy" | "study";
}

export interface SubstitutionResult {
  entries: Entry[]; // the temp timetable
  changes: Change[]; // drives yellow highlights + the absent-teacher report
  proxies: number;
  studies: number;
}

function substituteOnce(
  master: Entry[],
  absentIds: string[],
  data: SchoolData,
  seed: number
): SubstitutionResult {
  const rng = makeRng(seed);
  const absent = new Set(absentIds);
  const temp: Entry[] = master.map((e) => ({ ...e }));
  const fixedSlots = new Set(data.fixedBlocks.map((f) => `${f.day}|${f.periodId}`));

  // teacher occupancy in the temp timetable
  const occ = new Set<string>();
  for (const e of temp)
    if (e.teacherId) occ.add(slotKey(e.teacherId, e.day, e.periodId));

  // teachers who teach each class (any subject)
  const teachersOfClass = new Map<string, Set<string>>();
  for (const a of data.assignments) {
    const s = teachersOfClass.get(a.classId) ?? new Set<string>();
    s.add(a.teacherId);
    teachersOfClass.set(a.classId, s);
  }

  const canCover = (tid: string, day: string, pid: string) =>
    !absent.has(tid) &&
    data.availability.has(slotKey(tid, day, pid)) &&
    !occ.has(slotKey(tid, day, pid));

  const changes: Change[] = [];
  let proxies = 0;
  let studies = 0;

  for (const absentId of absentIds) {
    for (const day of DAYS) {
      const jobs = temp.filter((e) => e.teacherId === absentId && e.day === day);
      for (const job of jobs) {
        if (fixedSlots.has(`${day}|${job.periodId}`)) continue;
        const slot = slotKey(absentId, day, job.periodId);
        const originalSubjectId = job.subjectId;
        occ.delete(slot); // absent teacher's slot is now free of them

        // Priority 1: another teacher already assigned to this class
        const ideal = rng.shuffle([...(teachersOfClass.get(job.classId) ?? [])]);
        const pick = ideal.find((t) => canCover(t, day, job.periodId));
        if (pick) {
          job.teacherId = pick;
          occ.add(slotKey(pick, day, job.periodId));
          changes.push({
            classId: job.classId, day, periodId: job.periodId, absentTeacherId: absentId,
            originalSubjectId, newTeacherId: pick, newSubjectId: job.subjectId,
            kind: "same-class-teacher",
          });
          continue;
        }

        // Priority 2: any free teacher -> Proxy
        const anyone = rng
          .shuffle(data.teachers.map((t) => t.id))
          .find((t) => canCover(t, day, job.periodId));
        if (anyone) {
          job.teacherId = anyone;
          job.subjectId = S_PROXY;
          occ.add(slotKey(anyone, day, job.periodId));
          proxies++;
          changes.push({
            classId: job.classId, day, periodId: job.periodId, absentTeacherId: absentId,
            originalSubjectId, newTeacherId: anyone, newSubjectId: S_PROXY, kind: "proxy",
          });
          continue;
        }

        // Priority 3: Study period
        job.teacherId = null;
        job.subjectId = S_STUDY;
        studies++;
        changes.push({
          classId: job.classId, day, periodId: job.periodId, absentTeacherId: absentId,
          originalSubjectId, newTeacherId: null, newSubjectId: S_STUDY, kind: "study",
        });
      }
    }
  }
  return { entries: temp, changes, proxies, studies };
}

/** Tries several random runs and keeps the one with fewest study periods, then fewest proxies. */
export function runSubstitution(
  master: Entry[],
  absentIds: string[],
  data: SchoolData,
  tries = 25,
  baseSeed = Date.now() % 1_000_000
): SubstitutionResult {
  if (absentIds.length === 0)
    return { entries: [], changes: [], proxies: 0, studies: 0 };

  let best: SubstitutionResult | null = null;
  for (let i = 0; i < tries; i++) {
    const r = substituteOnce(master, absentIds, data, baseSeed + i);
    const s = r.studies * 100 + r.proxies * 10;
    if (!best || s < best.studies * 100 + best.proxies * 10) best = r;
    if (s === 0) break;
  }
  return best!;
}
