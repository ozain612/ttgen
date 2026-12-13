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

export interface Period {
  id: string;
  start: string;
  end: string;
  /** Day this period is fixed to (e.g. CCA), or null if a normal period */
  fixedDay: Day | null;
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
