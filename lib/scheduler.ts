import {
  DAYS,
  Day,
  Entry,
  S_CCA,
  S_PROXY,
  S_STUDY,
  SchoolData,
  Warning,
  makeRng,
  slotKey,
} from "./types";

export interface Score {
  total: number;
  study: number;
  proxy: number;
  /** subject taught more than twice to a class on the same day */
  dayRepeats: number;
  /** sum over classes of (most-taught subject count - least-taught count) */
  imbalance: number;
}

export interface RunResult {
  entries: Entry[];
  score: Score;
  seed: number;
  /** things the admin should look at (class teacher unavailable, linked teacher missing, ...) */
  warnings: Warning[];
}

export interface BestOfOptions {
  /** max number of full generations to try (default 40) */
  iterations?: number;
  /** stop searching after this many ms, whichever comes first (default 6000) */
  timeBudgetMs?: number;
  baseSeed?: number;
  /** prefer least-used subject first instead of pure random (default true) */
  balance?: boolean;
}

/** A schedulable unit for one class: one subject, or a group of linked subjects that run in parallel. */
interface Unit {
  subjects: string[];
  teachersBySubject: Map<string, string[]>;
}

/* ---------------------------------------------------------------- */
/*  Build units (single subjects + linked groups) per class          */
/* ---------------------------------------------------------------- */

function buildUnits(data: SchoolData): Map<string, Unit[]> {
  const skip = new Set([S_CCA, S_STUDY, S_PROXY]);
  const result = new Map<string, Unit[]>();

  for (const c of data.classes) {
    // subject -> teachers assigned to this class
    const tBy = new Map<string, string[]>();
    for (const a of data.assignments) {
      if (a.classId !== c.id || skip.has(a.subjectId)) continue;
      const list = tBy.get(a.subjectId) ?? [];
      if (!list.includes(a.teacherId)) list.push(a.teacherId);
      tBy.set(a.subjectId, list);
    }

    // union-find over linked subjects (only subjects that have a teacher)
    const parent = new Map<string, string>();
    for (const s of tBy.keys()) parent.set(s, s);
    const find = (x: string): string => {
      while (parent.get(x) !== x) {
        parent.set(x, parent.get(parent.get(x)!)!);
        x = parent.get(x)!;
      }
      return x;
    };
    for (const l of data.links) {
      if (l.classId !== c.id) continue;
      if (!parent.has(l.subjectA) || !parent.has(l.subjectB)) continue;
      parent.set(find(l.subjectA), find(l.subjectB));
    }

    const groups = new Map<string, string[]>();
    for (const s of tBy.keys()) {
      const r = find(s);
      groups.set(r, [...(groups.get(r) ?? []), s]);
    }

    result.set(
      c.id,
      [...groups.values()].map((subjects) => ({
        subjects,
        teachersBySubject: new Map(subjects.map((s) => [s, tBy.get(s)!])),
      }))
    );
  }
  return result;
}

/* ---------------------------------------------------------------- */
/*  One generation (port of timetable_generator.py + linked groups)  */
/* ---------------------------------------------------------------- */

export function generateOnce(
  data: SchoolData,
  seed: number,
  balance = true
): RunResult {
  const rng = makeRng(seed);
  const { classes, periods, fixedBlocks, teachers, assignments, availability } = data;

  const entries: Entry[] = [];
  const warnings: Warning[] = [];
  const occClass = new Set<string>();
  const occTeacher = new Set<string>();
  const count = new Map<string, number>(); // class|subject -> lessons placed

  const unitsByClass = buildUnits(data);

  /** Book one class slot with one or more (subject, teacher) entries. */
  const book = (
    classId: string,
    day: Day,
    periodId: string,
    picks: { subjectId: string; teacherId: string | null }[]
  ) => {
    occClass.add(slotKey(classId, day, periodId));
    for (const p of picks) {
      entries.push({ classId, day, periodId, subjectId: p.subjectId, teacherId: p.teacherId });
      if (p.teacherId) occTeacher.add(slotKey(p.teacherId, day, periodId));
      const k = `${classId}|${p.subjectId}`;
      count.set(k, (count.get(k) ?? 0) + 1);
    }
  };

  /** Choose a free, available teacher for every subject of a unit (distinct teachers). */
  const pickTeachers = (
    unit: Unit,
    day: Day,
    periodId: string,
    forced?: { subjectId: string; teacherId: string }
  ) => {
    const used = new Set<string>();
    const picks: { subjectId: string; teacherId: string }[] = [];
    const missing: string[] = [];
    const order = forced
      ? [forced.subjectId, ...unit.subjects.filter((s) => s !== forced.subjectId)]
      : unit.subjects;
    for (const s of order) {
      let chosen: string | undefined;
      if (forced && s === forced.subjectId) {
        chosen = forced.teacherId;
      } else {
        const opts = rng.shuffle([...unit.teachersBySubject.get(s)!]);
        chosen = opts.find(
          (t) =>
            !used.has(t) &&
            availability.has(slotKey(t, day, periodId)) &&
            !occTeacher.has(slotKey(t, day, periodId))
        );
      }
      if (chosen) {
        used.add(chosen);
        picks.push({ subjectId: s, teacherId: chosen });
      } else missing.push(s);
    }
    return { picks, missing };
  };

  // 1. Fixed blocks (e.g. CCA) for every class, always first. No teacher is consumed.
  for (const c of classes)
    for (const f of fixedBlocks)
      book(c.id, f.day, f.periodId, [{ subjectId: f.subjectId, teacherId: null }]);

  // 2. Class-teacher periods in the first period of each day
  if (periods.length === 0) throw new Error("No periods defined.");
  const firstId = periods[0].id;
  const fixedLookup = new Set(fixedBlocks.map((f) => `${f.day}|${f.periodId}`));

  for (const t of teachers) {
    if (!t.classTeacherOf) continue;
    const classId = t.classTeacherOf;
    const a = assignments.find((x) => x.teacherId === t.id && x.classId === classId);
    if (!a) continue; // class teacher has no subject in own class: skipped (as v1)
    const unit =
      (unitsByClass.get(classId) ?? []).find((u) => u.subjects.includes(a.subjectId)) ??
      ({
        subjects: [a.subjectId],
        teachersBySubject: new Map([[a.subjectId, [t.id]]]),
      } as Unit);

    for (const day of DAYS) {
      if (fixedLookup.has(`${day}|${firstId}`)) continue;
      if (occClass.has(slotKey(classId, day, firstId))) continue;

      if (occTeacher.has(slotKey(t.id, day, firstId))) {
        warnings.push({
          kind: "class-teacher-busy", classId, day, periodId: firstId,
          message: `Class teacher ${t.name} is already booked on ${day} ${firstId}; slot filled normally.`,
        });
        continue;
      }
      if (!availability.has(slotKey(t.id, day, firstId))) {
        warnings.push({
          kind: "class-teacher-unavailable", classId, day, periodId: firstId,
          message: `Class teacher ${t.name} is unavailable on ${day} ${firstId}; slot filled normally.`,
        });
        continue; // slot stays empty -> filled by the normal pass below
      }

      const { picks, missing } = pickTeachers(unit, day, firstId, {
        subjectId: a.subjectId,
        teacherId: t.id,
      });
      book(classId, day, firstId, picks);
      for (const s of missing)
        warnings.push({
          kind: "link-teacher-unavailable", classId, day, periodId: firstId,
          message: `No free teacher for linked subject ${s} in ${classId} on ${day} ${firstId}; it runs without ${s}.`,
        });
    }
  }

  // 3. Fill remaining slots
  const teacherPool = teachers.map((t) => t.id);
  const unitCount = (classId: string, u: Unit) =>
    Math.max(...u.subjects.map((s) => count.get(`${classId}|${s}`) ?? 0));

  for (const c of classes) {
    const base = unitsByClass.get(c.id) ?? [];
    for (const day of DAYS) {
      for (const p of periods) {
        if (occClass.has(slotKey(c.id, day, p.id))) continue;

        const cand = rng.shuffle([...base]);
        if (balance) cand.sort((x, y) => unitCount(c.id, x) - unitCount(c.id, y));

        // Attempt 1: a subject (or whole linked group) with every teacher free + available
        let filled = false;
        for (const u of cand) {
          const { picks, missing } = pickTeachers(u, day, p.id);
          if (missing.length === 0) {
            book(c.id, day, p.id, picks);
            filled = true;
            break;
          }
        }
        if (filled) continue;

        // Attempt 2: any free available teacher -> Proxy
        for (const tid of rng.shuffle([...teacherPool])) {
          if (
            availability.has(slotKey(tid, day, p.id)) &&
            !occTeacher.has(slotKey(tid, day, p.id))
          ) {
            book(c.id, day, p.id, [{ subjectId: S_PROXY, teacherId: tid }]);
            filled = true;
            break;
          }
        }
        if (filled) continue;

        // Attempt 3: Study period
        book(c.id, day, p.id, [{ subjectId: S_STUDY, teacherId: null }]);
      }
    }
  }

  return { entries, score: scoreTimetable(entries), seed, warnings };
}

/* ---------------------------------------------------------------- */
/*  Scoring (lower is better)                                        */
/* ---------------------------------------------------------------- */

export function scoreTimetable(entries: Entry[]): Score {
  let study = 0;
  let proxy = 0;
  const perDay = new Map<string, number>(); // class|day|subject
  const perClass = new Map<string, Map<string, number>>(); // class -> subject -> n

  for (const e of entries) {
    if (e.subjectId === S_STUDY) study++;
    else if (e.subjectId === S_PROXY) proxy++;
    if (
      e.subjectId === S_CCA ||
      e.subjectId === S_STUDY ||
      e.subjectId === S_PROXY ||
      e.subjectId.startsWith("F_")
    )
      continue;

    const k = `${e.classId}|${e.day}|${e.subjectId}`;
    perDay.set(k, (perDay.get(k) ?? 0) + 1);

    const m = perClass.get(e.classId) ?? new Map<string, number>();
    m.set(e.subjectId, (m.get(e.subjectId) ?? 0) + 1);
    perClass.set(e.classId, m);
  }

  let dayRepeats = 0;
  for (const n of perDay.values()) if (n > 2) dayRepeats += n - 2;

  let imbalance = 0;
  for (const m of perClass.values()) {
    const v = [...m.values()];
    if (v.length) imbalance += Math.max(...v) - Math.min(...v);
  }

  return {
    total: study * 100 + proxy * 10 + dayRepeats * 3 + imbalance,
    study,
    proxy,
    dayRepeats,
    imbalance,
  };
}

/* ---------------------------------------------------------------- */
/*  Best-of-N                                                        */
/* ---------------------------------------------------------------- */

export function generateBest(data: SchoolData, opts: BestOfOptions = {}) {
  const iterations = opts.iterations ?? 40;
  const budget = opts.timeBudgetMs ?? 6000;
  const baseSeed = opts.baseSeed ?? Date.now() % 1_000_000;
  const started = Date.now();

  let best: RunResult | null = null;
  let first: RunResult | null = null;
  let tried = 0;

  for (let i = 0; i < iterations; i++) {
    const run = generateOnce(data, baseSeed + i, opts.balance ?? true);
    tried++;
    if (!first) first = run;
    // warnings count against a run too, so a run that honours class teachers/links wins ties
    const total = run.score.total + run.warnings.length * 50;
    const bestTotal = best ? best.score.total + best.warnings.length * 50 : Infinity;
    if (total < bestTotal) best = run;
    if (best!.score.total === 0 && best!.warnings.length === 0) break;
    if (Date.now() - started > budget) break;
  }

  return {
    best: best!,
    /** the very first attempt, i.e. what a single run (v1 behaviour) would have given */
    firstAttempt: first!,
    tried,
    elapsedMs: Date.now() - started,
  };
}
