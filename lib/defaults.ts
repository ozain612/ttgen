export interface DefaultClass {
  id: string;
  name: string;
}

export interface DefaultPeriod {
  id: string;
  start: string;
  end: string;
  fixedDay: string | null;
}

/** Grades 1-12, sections A-D => 48 classes (1A..12D). */
export const DEFAULT_CLASSES: DefaultClass[] = (() => {
  const out: DefaultClass[] = [];
  for (let grade = 1; grade <= 12; grade++) {
    for (const section of ["A", "B", "C", "D"]) {
      out.push({ id: `${grade}${section}`, name: `Class ${grade}${section}` });
    }
  }
  return out;
})();

/** P1-P8. Lunch 11:00-11:30 is not a period. Fixed blocks live in FixedPeriods. */
export const DEFAULT_PERIODS: DefaultPeriod[] = [
  { id: "P1", start: "09:00", end: "09:40", fixedDay: null },
  { id: "P2", start: "09:40", end: "10:20", fixedDay: null },
  { id: "P3", start: "10:20", end: "11:00", fixedDay: null },
  { id: "P4", start: "11:30", end: "12:10", fixedDay: null },
  { id: "P5", start: "12:10", end: "12:50", fixedDay: null },
  { id: "P6", start: "12:50", end: "13:30", fixedDay: null },
  { id: "P7", start: "13:30", end: "14:10", fixedDay: null },
  { id: "P8", start: "14:10", end: "14:50", fixedDay: null },
];

export interface DefaultFixedPeriod {
  id: string;
  name: string;
  day: string;
  periodId: string;
}

/** CCA runs for every class on Saturday P1 and P2. */
export const DEFAULT_FIXED_PERIODS: DefaultFixedPeriod[] = [
  { id: "CCA", name: "CCA", day: "Saturday", periodId: "P1" },
  { id: "CCA", name: "CCA", day: "Saturday", periodId: "P2" },
];

/* Header rows + seed helpers shared by sheet creation and the idempotent loader. */

export const CLASSES_HEADER = ["id", "name"];
export const PERIODS_HEADER = ["id", "start", "end", "fixed_day"];
export const FIXED_PERIODS_HEADER = ["id", "name", "day", "period_id"];
export const SUBJECTS_HEADER = ["id", "name"];

/** Built-in system subjects seeded into a new sheet. */
export const SYSTEM_SUBJECTS: string[][] = [
  ["S_CCA", "CCA"],
  ["S_STUDY", "Study Period"],
  ["S_PROXY", "Proxy"],
];

export function seedClassRows(): string[][] {
  return DEFAULT_CLASSES.map((c) => [c.id, c.name]);
}

export function seedPeriodRows(): string[][] {
  return DEFAULT_PERIODS.map((p) => [p.id, p.start, p.end, p.fixedDay ?? ""]);
}

export function seedFixedPeriodRows(): string[][] {
  return DEFAULT_FIXED_PERIODS.map((f) => [f.id, f.name, f.day, f.periodId]);
}
