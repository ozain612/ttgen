import assert from "node:assert";
import {
  DAYS,
  Day,
  FixedBlock,
  S_CCA,
  SchoolData,
  fixedSubjectId,
  slotKey,
} from "./types";
import { generateOnce } from "./scheduler";
import { runSubstitution } from "./substitution";
import { DEFAULT_CLASSES, DEFAULT_FIXED_PERIODS, DEFAULT_PERIODS } from "./defaults";

const defaultPeriods = DEFAULT_PERIODS.map((p) => ({
  id: p.id,
  start: p.start,
  end: p.end,
  fixedDay: null,
}));
const cca: FixedBlock[] = DEFAULT_FIXED_PERIODS.map((f) => ({
  id: f.id,
  name: f.name,
  subjectId: S_CCA,
  day: f.day as Day,
  periodId: f.periodId,
}));

function defaults(): SchoolData {
  return {
    classes: DEFAULT_CLASSES.map((c) => ({ ...c })),
    periods: defaultPeriods.map((p) => ({ ...p })),
    fixedBlocks: cca.map((b) => ({ ...b })),
    teachers: [],
    assignments: [],
    availability: new Set<string>(),
    links: [],
  };
}

const isFixedSlot = (day: string, periodId: string) =>
  day === "Saturday" && (periodId === "P1" || periodId === "P2");

/* (a) no teachers/assignments: every fixed block is still placed for every class */
{
  const data = defaults();
  const run = generateOnce(data, 1, false);
  assert.equal(run.entries.length, data.classes.length * DAYS.length * data.periods.length, "all class slots filled");
  assert.ok(run.entries.every((e) => e.teacherId === null), "no teacher on any entry");
  for (const c of data.classes) {
    for (const pid of ["P1", "P2"]) {
      const e = run.entries.find((x) => x.classId === c.id && x.day === "Saturday" && x.periodId === pid);
      assert.ok(e, `fixed block placed for ${c.id} Saturday ${pid}`);
      assert.equal(e.subjectId, S_CCA, "fixed subject is CCA");
      assert.equal(e.teacherId, null, "fixed block has no teacher");
    }
  }
}

const twoClasses = (): SchoolData => {
  const data = defaults();
  data.classes = [
    { id: "C1", name: "Class 1" },
    { id: "C2", name: "Class 2" },
  ];
  data.teachers = [{ id: "T1", name: "T1", classTeacherOf: "C1" }];
  data.assignments = [
    { teacherId: "T1", classId: "C1", subjectId: "ENG" },
    { teacherId: "T1", classId: "C2", subjectId: "ENG" },
  ];
  data.availability = new Set(
    DAYS.flatMap((d) => data.periods.map((p) => slotKey("T1", d, p.id)))
  );
  return data;
};

/* (b)/(d) available teacher stays free in fixed slots; no class-teacher warning */
const teacherData = twoClasses();
const teacherRun = generateOnce(teacherData, 2, false);
{
  assert.equal(teacherRun.warnings.length, 0, "no class-teacher warning for fixed slots");
  const fixedEntries = teacherRun.entries.filter((e) => isFixedSlot(e.day, e.periodId));
  assert.ok(fixedEntries.length > 0, "fixed entries exist");
  assert.ok(fixedEntries.every((e) => e.subjectId === S_CCA && e.teacherId === null), "fixed entries untouched");
  assert.ok(
    teacherRun.entries.every((e) => !(e.teacherId === "T1" && isFixedSlot(e.day, e.periodId))),
    "teacher not consumed by a fixed slot"
  );
}

/* (c) substitution never changes fixed cells */
{
  const sub = runSubstitution(teacherRun.entries, ["T1"], teacherData, 5, 3);
  for (const e of sub.entries.filter((x) => isFixedSlot(x.day, x.periodId))) {
    assert.equal(e.subjectId, S_CCA, "fixed subject survives substitution");
    assert.equal(e.teacherId, null, "fixed cell has no teacher after substitution");
  }
  assert.ok(
    sub.changes.every((c) => !isFixedSlot(c.day, c.periodId)),
    "no substitution change on a fixed slot"
  );
  assert.ok(sub.changes.length > 0, "substitution still ran for normal slots");
}

/* (e) removing all teachers never removes fixed blocks */
{
  const data: SchoolData = { ...teacherData, teachers: [], assignments: [], availability: new Set() };
  const run = generateOnce(data, 3, false);
  for (const c of data.classes) {
    for (const pid of ["P1", "P2"]) {
      const e = run.entries.find((x) => x.classId === c.id && x.day === "Saturday" && x.periodId === pid);
      assert.ok(e && e.subjectId === S_CCA, "fixed block survives with no teachers");
    }
  }
}

/* (f) defaults: CCA on Saturday P1/P2 for all 48 classes, no class teacher on Saturday P1 */
{
  const data = defaults();
  data.teachers = [{ id: "T1", name: "T1", classTeacherOf: data.classes[0].id }];
  data.assignments = [{ teacherId: "T1", classId: data.classes[0].id, subjectId: "ENG" }];
  data.availability = new Set(DAYS.flatMap((d) => data.periods.map((p) => slotKey("T1", d, p.id))));
  const run = generateOnce(data, 4, false);
  assert.equal(data.classes.length, 48, "48 default classes");
  for (const c of data.classes) {
    for (const pid of ["P1", "P2"]) {
      const e = run.entries.find((x) => x.classId === c.id && x.day === "Saturday" && x.periodId === pid);
      assert.ok(e && e.subjectId === S_CCA && e.teacherId === null, `default CCA for ${c.id} ${pid}`);
    }
  }
  assert.ok(
    run.entries.every((e) => !(e.teacherId === "T1" && e.day === "Saturday" && e.periodId === "P1")),
    "class teacher not placed on fixed Saturday P1"
  );
}

/* fixed subject id rule: CCA -> S_CCA, otherwise F_ + name slug */
{
  assert.equal(fixedSubjectId("CCA"), S_CCA, "CCA maps to S_CCA");
  assert.equal(fixedSubjectId(" cca "), S_CCA, "CCA is case/space insensitive");
  assert.equal(fixedSubjectId("Assembly Hall"), "F_ASSEMBLY_HALL", "other names map to F_ slug");
  const data = defaults();
  data.classes = [{ id: "C1", name: "Class 1" }];
  data.fixedBlocks = [
    { id: "ASSEMBLY", name: "Assembly", subjectId: fixedSubjectId("Assembly"), day: "Monday", periodId: "P2" },
  ];
  const run = generateOnce(data, 5, false);
  const e = run.entries.find((x) => x.classId === "C1" && x.day === "Monday" && x.periodId === "P2");
  assert.ok(e, "custom fixed block placed");
  assert.equal(e.subjectId, "F_ASSEMBLY", "custom fixed subject id");
}

console.log("test-fixed: all assertions passed");
