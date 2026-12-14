import {
  DAYS,
  Entry,
  S_CCA,
  S_PROXY,
  S_STUDY,
  slotKey,
} from "./types";
import type { LoadedData } from "./data";

export interface CellLine {
  main: string;
  sub?: string;
}
export interface GridCell {
  lines: CellLine[];
  special: boolean;
  changed: boolean;
}
export interface Grid {
  title: string;
  periods: { id: string; label: string }[];
  rows: { day: string; cells: (GridCell | null)[] }[];
}

export function makeLookups(loaded: LoadedData) {
  const subject = new Map(loaded.subjects.map((s) => [s.id, s.name]));
  const fixed = new Map(loaded.data.fixedBlocks.map((f) => [f.subjectId, f.name]));
  const fixedIds = new Set(loaded.data.fixedBlocks.map((f) => f.subjectId));
  const teacher = new Map(loaded.teachers.map((t) => [t.id, t.name]));
  const className = new Map(loaded.classes.map((c) => [c.id, c.name]));
  const subjectName = (id: string) =>
    fixed.get(id) ??
    (id === S_CCA ? "CCA" : id === S_STUDY ? "Study Period" : id === S_PROXY ? "Proxy" : subject.get(id) ?? id);
  const teacherName = (id: string | null) => (id ? teacher.get(id) ?? id : "");
  const classNameOf = (id: string) => className.get(id) ?? id;
  return { subjectName, teacherName, classNameOf, fixedIds };
}

function groupByClassSlot(entries: Entry[]): Map<string, Entry[]> {
  const m = new Map<string, Entry[]>();
  for (const e of entries) {
    const k = slotKey(e.classId, e.day, e.periodId);
    m.set(k, [...(m.get(k) ?? []), e]);
  }
  return m;
}

function groupByTeacherSlot(entries: Entry[]): Map<string, Entry[]> {
  const m = new Map<string, Entry[]>();
  for (const e of entries) {
    if (!e.teacherId) continue;
    const k = slotKey(e.teacherId, e.day, e.periodId);
    m.set(k, [...(m.get(k) ?? []), e]);
  }
  return m;
}

function periodCols(loaded: LoadedData) {
  return loaded.data.periods.map((p) => ({ id: p.id, label: p.id }));
}

function emptyRows(periods: { id: string }[]): Grid["rows"] {
  return DAYS.map((day) => ({
    day,
    cells: periods.map(() => null) as (GridCell | null)[],
  }));
}

/** Master timetable for one class (or substituted: pass temp + changed set). */
export function buildClassGrid(
  loaded: LoadedData,
  classId: string,
  entries: Entry[],
  changed?: Set<string>
): Grid {
  const { subjectName, teacherName, classNameOf, fixedIds } = makeLookups(loaded);
  const periods = periodCols(loaded);
  const rows = emptyRows(periods);
  const slotMap = groupByClassSlot(entries);
  const className = classNameOf(classId);

  periods.forEach((p, pi) => {
    DAYS.forEach((day, di) => {
      const key = slotKey(classId, day, p.id);
      const list = slotMap.get(key);
      if (!list || list.length === 0) return;
      const isChanged = changed?.has(key) ?? false;
      const special = list.some(
        (e) => e.subjectId === S_CCA || e.subjectId === S_PROXY || fixedIds.has(e.subjectId)
      );
      rows[di].cells[pi] = {
        special,
        changed: isChanged,
        lines: list.map((e) => ({ main: subjectName(e.subjectId), sub: teacherName(e.teacherId) })),
      };
    });
  });

  return { title: `${className} — Timetable`, periods, rows };
}

/** Master timetable for one teacher. */
export function buildTeacherGrid(loaded: LoadedData, teacherId: string, entries: Entry[]): Grid {
  const { subjectName, classNameOf, teacherName, fixedIds } = makeLookups(loaded);
  const periods = periodCols(loaded);
  const rows = emptyRows(periods);
  const slotMap = groupByTeacherSlot(entries);

  periods.forEach((p, pi) => {
    DAYS.forEach((day, di) => {
      const key = slotKey(teacherId, day, p.id);
      const list = slotMap.get(key);
      if (!list || list.length === 0) return;
      const special = list.some(
        (e) => e.subjectId === S_CCA || e.subjectId === S_PROXY || fixedIds.has(e.subjectId)
      );
      rows[di].cells[pi] = {
        special,
        changed: false,
        lines: list.map((e) => ({ main: subjectName(e.subjectId), sub: classNameOf(e.classId) })),
      };
    });
  });

  return { title: `${teacherName(teacherId)} — Timetable`, periods, rows };
}

/** Substituted timetable for one affected class (changed cells highlighted). */
export function buildSubstitutedClassGrid(loaded: LoadedData, classId: string): Grid {
  const changed = new Set(
    loaded.tempChanges
      .filter((c) => c.classId === classId)
      .map((c) => slotKey(c.classId, c.day, c.periodId))
  );
  return buildClassGrid(loaded, classId, loaded.temp, changed);
}

/**
 * Substitution report for an absent teacher: each cell shows what the class was
 * meant to have and who is covering now.
 */
export function buildSubstitutedTeacherGrid(loaded: LoadedData, absentTeacherId: string): Grid {
  const { subjectName, teacherName, classNameOf } = makeLookups(loaded);
  const periods = periodCols(loaded);
  const rows = emptyRows(periods);
  const changes = loaded.tempChanges.filter((c) => c.absentTeacherId === absentTeacherId);

  for (const c of changes) {
    const di = (DAYS as readonly string[]).indexOf(c.day);
    const pi = periods.findIndex((p) => p.id === c.periodId);
    if (di < 0 || pi < 0) continue;
    const cover = c.newTeacherId
      ? c.kind === "study"
        ? "Study Period"
        : teacherName(c.newTeacherId)
      : "Study Period";
    rows[di].cells[pi] = {
      special: false,
      changed: true,
      lines: [
        { main: subjectName(c.originalSubjectId), sub: classNameOf(c.classId) },
        { main: `Cover: ${cover}` },
      ],
    };
  }

  return { title: `${teacherName(absentTeacherId)} — Substitution report`, periods, rows };
}

/** Classes that have at least one substitution change. */
export function classesWithChanges(loaded: LoadedData): string[] {
  return [...new Set(loaded.tempChanges.map((c) => c.classId))];
}

export function absentTeachersWithChanges(loaded: LoadedData): string[] {
  return [...new Set(loaded.tempChanges.map((c) => c.absentTeacherId))];
}

export function gridToMatrix(grid: Grid): string[][] {
  const header = ["Day", ...grid.periods.map((p) => p.label)];
  const body = grid.rows.map((r) => [
    r.day,
    ...r.cells.map((c) =>
      c ? c.lines.map((l) => (l.sub ? `${l.main} / ${l.sub}` : l.main)).join(" | ") : ""
    ),
  ]);
  return [header, ...body];
}

export type ViewMode = "class" | "teacher" | "sub-class" | "sub-teacher";

export const VIEW_MODES: { slug: ViewMode; label: string; short: string }[] = [
  { slug: "class", label: "Master Timetable (by Class)", short: "Master (by Class)" },
  { slug: "teacher", label: "Master Timetable (by Teacher)", short: "Master (by Teacher)" },
  { slug: "sub-class", label: "Substituted Timetable (by Class)", short: "Substituted (by Class)" },
  { slug: "sub-teacher", label: "Substituted Timetable (by Teacher)", short: "Substituted (by Teacher)" },
];

export function isViewMode(s: string): s is ViewMode {
  return VIEW_MODES.some((m) => m.slug === s);
}

export interface ModeView {
  options: { key: string; label: string }[];
  grids: Record<string, Grid>;
}

/** Everything needed to render one view mode: the dropdown options and each grid. */
export function buildModeView(loaded: LoadedData, mode: ViewMode): ModeView {
  const { classNameOf, teacherName } = makeLookups(loaded);
  const options: { key: string; label: string }[] = [];
  const grids: Record<string, Grid> = {};

  if (mode === "class") {
    for (const c of loaded.classes) {
      options.push({ key: c.id, label: c.name });
      grids[c.id] = buildClassGrid(loaded, c.id, loaded.master);
    }
  } else if (mode === "teacher") {
    for (const t of loaded.teachers) {
      options.push({ key: t.id, label: `${t.name} (${t.id})` });
      grids[t.id] = buildTeacherGrid(loaded, t.id, loaded.master);
    }
  } else if (mode === "sub-class") {
    for (const classId of classesWithChanges(loaded)) {
      options.push({ key: classId, label: classNameOf(classId) });
      grids[classId] = buildSubstitutedClassGrid(loaded, classId);
    }
  } else {
    for (const tid of absentTeachersWithChanges(loaded)) {
      options.push({ key: tid, label: teacherName(tid) });
      grids[tid] = buildSubstitutedTeacherGrid(loaded, tid);
    }
  }

  return { options, grids };
}

