import { DAYS, S_CCA, SchoolData, slotKey, Teacher, Assignment } from "./types";
import { generateBest, generateOnce } from "./scheduler";
import { runSubstitution } from "./substitution";

// --- synthetic school: 8 classes, 8 periods, CCA fixed on Friday P8, 16 teachers ---
const classes = Array.from({ length: 8 }, (_, i) => ({ id: `C${i + 1}`, name: `Class ${i + 1}` }));
const periods = Array.from({ length: 8 }, (_, i) => ({
  id: `P${i + 1}`, start: "", end: "", fixedDay: null,
}));
const fixedBlocks = [{ id: "CCA", name: "CCA", subjectId: S_CCA, day: "Friday" as const, periodId: "P8" }];
const subjects = ["ENG", "MAT", "SCI", "SST", "HIN", "CS", "ART"];
const teachers: Teacher[] = [];
const assignments: Assignment[] = [];
let n = 0;
// 2 teachers per subject-ish; each teaches several classes
subjects.forEach((s, si) => {
  for (let k = 0; k < 2; k++) {
    const id = `T${++n}`;
    teachers.push({ id, name: id, classTeacherOf: null });
    classes.forEach((c, ci) => { if ((ci + k) % 2 === 0) assignments.push({ teacherId: id, classId: c.id, subjectId: s }); });
  }
});
// class teachers = first 8 teachers
classes.forEach((c, i) => {
  const t = teachers[i];
  const a = assignments.find((x) => x.teacherId === t.id && x.classId === c.id)
         ?? (assignments.push({ teacherId: t.id, classId: c.id, subjectId: "ENG" }), assignments.at(-1)!);
  t.classTeacherOf = c.id;
});
// availability: everyone free except some part-timers missing afternoons
const availability = new Set<string>();
teachers.forEach((t, ti) => {
  for (const d of DAYS) for (const p of periods) {
    const partTime = ti % 5 === 0 && ["P6", "P7"].includes(p.id);
    const offDay = ti % 7 === 0 && d === "Wednesday";
    if (!partTime && !offDay) availability.add(slotKey(t.id, d, p.id));
  }
});
// linked (parallel) subjects: C1 ENG+ART (ENG teacher T1 is C1's class teacher), C3 CS+SCI
const links = [
  { classId: "C1", subjectA: "ENG", subjectB: "ART" },
  { classId: "C3", subjectA: "CS", subjectB: "SCI" },
];
const data: SchoolData = { classes, periods, fixedBlocks, teachers, assignments, availability, links };

// --- compare v1 behaviour (single random run) vs best-of-40, over 10 trials ---
let v1 = 0, v2 = 0, v1s = 0, v2s = 0, v1p = 0, v2p = 0, ms = 0;
const TRIALS = 10;
for (let t = 0; t < TRIALS; t++) {
  const single = generateOnce(data, 1000 + t * 977, false); // v1-like: pure random
  const r = generateBest(data, { iterations: 40, baseSeed: 5000 + t * 977 });
  v1 += single.score.total; v2 += r.best.score.total;
  v1s += single.score.study; v2s += r.best.score.study;
  v1p += single.score.proxy; v2p += r.best.score.proxy;
  ms += r.elapsedMs;
}
const f = (x: number) => (x / TRIALS).toFixed(1);
console.log("avg over", TRIALS, "trials");
console.log("             total  study  proxy");
console.log("v1 single :", f(v1), f(v1s), f(v1p));
console.log("v2 best/40:", f(v2), f(v2s), f(v2p), `(${(ms / TRIALS).toFixed(0)} ms per search)`);

// --- sanity: no teacher double-booking; multi-entry class slots only for linked subjects ---
const best = generateBest(data, { baseSeed: 42 }).best;
const seenT = new Set<string>();
const bySlot = new Map<string, string[]>();
let clash = 0;
for (const e of best.entries) {
  if (e.teacherId) { const tk = slotKey(e.teacherId, e.day, e.periodId); if (seenT.has(tk)) clash++; seenT.add(tk); }
  const ck = slotKey(e.classId, e.day, e.periodId);
  bySlot.set(ck, [...(bySlot.get(ck) ?? []), e.subjectId]);
}
const linkSet = new Set(links.flatMap((l) => [`${l.classId}|${l.subjectA}`, `${l.classId}|${l.subjectB}`]));
let badMulti = 0, brokenLinks = 0;
for (const [ck, subs] of bySlot) {
  const cls = ck.split("|")[0];
  if (subs.length > 1 && !subs.every((s) => linkSet.has(`${cls}|${s}`))) badMulti++;
}
for (const l of links) for (const d of DAYS) for (const p of periods) {
  const subs = bySlot.get(slotKey(l.classId, d, p.id)) ?? [];
  if (subs.includes(l.subjectA) !== subs.includes(l.subjectB)) brokenLinks++;
}
console.log("slots:", bySlot.size, "expected:", classes.length * DAYS.length * periods.length,
  "| teacher clashes:", clash, "| bad multi-entry slots:", badMulti, "| split links:", brokenLinks);
console.log("warnings:", best.warnings.length, best.warnings.slice(0, 3).map((w) => w.message));
const c1first = DAYS.map((d) => (bySlot.get(slotKey("C1", d, "P1")) ?? []).join("+"));
console.log("C1 period 1 per day:", c1first.join(" | "));

// --- substitution ---
const sub = runSubstitution(best.entries, ["T3", "T9"], data, 25, 7);
const stillAbsent = sub.entries.filter((e) => e.teacherId === "T3" || e.teacherId === "T9").length;
console.log("substitution: changes", sub.changes.length, "proxy", sub.proxies, "study", sub.studies, "absent still teaching:", stillAbsent);
