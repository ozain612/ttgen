import assert from "node:assert";
import { parseTabs } from "./data";

function tab(header: string[], ...rows: string[][]): string[][] {
  return [header, ...rows];
}

const map = new Map<string, string[][]>([
  ["Classes", tab(["id", "name"], ["C1", "Class 1"], ["C2", "Class 2"])],
  ["Subjects", tab(["id", "name"], ["S_CCA", "CCA"], ["ENG", "English"], ["MAT", "Maths"])],
  [
    "Teachers",
    tab(["id", "name", "class_teacher_of"], ["T001", "Alice", "C1"], ["T002", "Bob", ""]),
  ],
  [
    "Assignments",
    tab(["teacher_id", "class_id", "subject_id"], ["T001", "C1", "ENG"], ["T002", "C2", "MAT"]),
  ],
  ["ClassLinks", tab(["class_id", "subject_a", "subject_b"], ["C1", "ENG", "MAT"])],
  [
    "Periods",
    tab(
      ["id", "start", "end", "fixed_day"],
      ["P2", "10:00", "10:45", ""],
      ["P1", "09:00", "09:45", ""],
      ["P0", "08:00", "08:30", "Saturday"]
    ),
  ],
  [
    "Availability",
    tab(["teacher_id", "day", "period_id"], ["T001", "Monday", "P1"], ["T002", "Tuesday", "P2"]),
  ],
  [
    "FixedPeriods",
    tab(["id", "name", "day", "period_id"], ["ASSEMBLY", "Assembly", "Monday", "P2"]),
  ],
  [
    "MasterTimetable",
    tab(
      ["class_id", "day", "period_id", "subject_id", "teacher_id"],
      ["C1", "Monday", "P1", "ENG", "T001"],
      ["C2", "Monday", "P1", "S_STUDY", ""]
    ),
  ],
  ["TempTimetable", tab(["class_id", "day", "period_id", "subject_id", "teacher_id"])],
  ["AbsentList", tab(["teacher_id"], ["T001"])],
  [
    "Meta",
    tab(
      ["key", "value"],
      ["seed", "42"],
      ["temp_changes", JSON.stringify([{ classId: "C1", day: "Monday", periodId: "P1", absentTeacherId: "T001", originalSubjectId: "ENG", newTeacherId: "T002", newSubjectId: "ENG", kind: "proxy" }])]
    ),
  ],
]);

const loaded = parseTabs("sheet-x", map);

assert.equal(loaded.classes.length, 2, "classes");
assert.equal(loaded.subjects.length, 3, "subjects");
assert.equal(loaded.teachers.length, 2, "teachers");
assert.equal(loaded.teachers[0].classTeacherOf, "C1", "class teacher set");
assert.equal(loaded.teachers[1].classTeacherOf, null, "empty class teacher -> null");
assert.equal(loaded.data.assignments.length, 2, "assignments");
assert.equal(loaded.data.links.length, 1, "links");

assert.deepEqual(
  loaded.data.periods.map((p) => p.id),
  ["P0", "P1", "P2"],
  "periods sorted by start time"
);
assert.equal(loaded.data.periods[0].fixedDay, null, "legacy fixed day cleared");
assert.equal(loaded.needsMigration, true, "legacy fixed day triggers migration");
assert.deepEqual(
  loaded.data.fixedBlocks.map((b) => `${b.subjectId}|${b.day}|${b.periodId}`).sort(),
  ["F_ASSEMBLY|Monday|P2", "S_CCA|Saturday|P0"],
  "fixed blocks parsed and legacy period migrated to CCA"
);

assert.ok(loaded.data.availability.has("T001|Monday|P1"), "availability key");
assert.equal(loaded.data.availability.size, 2, "availability size");

assert.equal(loaded.master.length, 2, "master entries");
assert.equal(loaded.master[1].teacherId, null, "empty teacher id -> null");
assert.equal(loaded.absent[0], "T001", "absent list");
assert.equal(loaded.meta.seed, "42", "meta value");
assert.equal(loaded.tempChanges.length, 1, "temp changes parsed from meta");
assert.equal(loaded.tempChanges[0].kind, "proxy", "temp change kind");

console.log("test-data: all assertions passed");
