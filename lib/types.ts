export const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;
export type Day = (typeof DAYS)[number];

export const S_CCA = "S_CCA";
export const S_STUDY = "S_STUDY";
export const S_PROXY = "S_PROXY";

/** Subject id used by a fixed block: S_CCA for CCA, otherwise F_ + name slug. */
export function fixedSubjectId(name: string): string {
  const clean = name.trim();
  if (clean.toUpperCase() === "CCA") return S_CCA;
  const slug = clean
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return `F_${slug || "BLOCK"}`;
}

export interface Period {
  id: string;
  start: string;
  end: string;
  /** Legacy: old sheets stored the fixed day on the period. Migrated to FixedPeriods. */
  fixedDay: Day | null;
}

/** One named block (e.g. CCA) placed on a day + period for every class. */
export interface FixedBlock {
  /** Grouping id from the FixedPeriods sheet (e.g. "CCA") */
  id: string;
  name: string;
  /** Subject id shown in timetable cells: S_CCA for CCA, otherwise F_<name> */
  subjectId: string;
  day: Day;
  periodId: string;
}

export interface Assignment {
  teacherId: string;
  classId: string;
  subjectId: string;
}

export interface Teacher {
  id: string;
  name: string;
  /** Class this teacher is class teacher of, if any */
  classTeacherOf: string | null;
}

/** Two subjects in one class that must run in the SAME period (parallel electives, e.g. CS and Bio). */
export interface SubjectLink {
  classId: string;
  subjectA: string;
  subjectB: string;
}

export interface Warning {
  kind: "class-teacher-unavailable" | "class-teacher-busy" | "link-teacher-unavailable";
  classId: string;
  day: Day;
  periodId: string;
  message: string;
}

export interface SchoolData {
  classes: { id: string; name: string }[];
  /** Linked (parallel) subjects per class. Chains are merged: A-B and B-C form one group of three. */
  links: SubjectLink[];
  /** MUST be sorted in school order; the first one is "first period" */
  periods: Period[];
  /** Named blocks always placed for every class (e.g. CCA on Saturday P1/P2). */
  fixedBlocks: FixedBlock[];
  teachers: Teacher[];
  assignments: Assignment[];
  /** Set of "teacherId|day|periodId" keys where the teacher is AVAILABLE */
  availability: Set<string>;
}

export interface Entry {
  classId: string;
  day: Day;
  periodId: string;
  subjectId: string;
  teacherId: string | null;
}

export const slotKey = (a: string, day: string, p: string) => `${a}|${day}|${p}`;

/** Small seedable RNG (mulberry32) so a good timetable can be reproduced by its seed. */
export function makeRng(seed: number) {
  let t = seed >>> 0;
  const next = () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
  const shuffle = <T,>(arr: T[]): T[] => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };
  return { next, shuffle };
}
