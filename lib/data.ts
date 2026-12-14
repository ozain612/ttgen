import {
  DAYS,
  Day,
  Entry,
  SchoolData,
  Teacher,
  slotKey,
} from "./types";
import {
  TAB_LIST,
  TABS,
  getClients,
  getOrCreateSheet,
  getPublicSheetClient,
} from "./sheets";
import type { Change } from "./substitution";
import { createTtlCache } from "./ttl-cache";

export type Row = Record<string, string>;

export interface LoadedData {
  sheetId: string;
  data: SchoolData;
  subjects: { id: string; name: string }[];
  teachers: Teacher[];
  classes: { id: string; name: string }[];
  master: Entry[];
  temp: Entry[];
  /** change list from the last substitution run, stored as JSON in Meta */
  tempChanges: Change[];
  absent: string[];
  meta: Record<string, string>;
}

function rowsToObjects(values: string[][] | undefined | null): Row[] {
  if (!values || values.length < 1) return [];
  const header = values[0].map((h) => (h ?? "").trim());
  return values
    .slice(1)
    .filter((r) => r.some((c) => c && String(c).trim().length))
    .map((r) => {
      const o: Row = {};
      header.forEach((h, i) => {
        if (h) o[h] = String(r[i] ?? "").trim();
      });
      return o;
    });
}

function isDay(s: string): s is Day {
  return (DAYS as readonly string[]).includes(s);
}

function toEntries(rows: Row[]): Entry[] {
  return rows
    .filter((r) => r.class_id && r.day && r.period_id && r.subject_id)
    .map((r) => ({
      classId: r.class_id,
      day: r.day as Day,
      periodId: r.period_id,
      subjectId: r.subject_id,
      teacherId: r.teacher_id || null,
    }));
}

function tabMap(valueRanges: any[] | undefined | null): Map<string, string[][]> {
  const map = new Map<string, string[][]>();
  TAB_LIST.forEach((tab, i) => {
    const vr = valueRanges?.[i];
    map.set(tab, (vr?.values as string[][]) ?? []);
  });
  return map;
}

export function parseTabs(sheetId: string, map: Map<string, string[][]>): LoadedData {
  const get = (tab: string) => rowsToObjects(map.get(tab));

  const classes = get("Classes")
    .filter((r) => r.id)
    .map((r) => ({ id: r.id, name: r.name || r.id }));

  const subjects = get("Subjects")
    .filter((r) => r.id)
    .map((r) => ({ id: r.id, name: r.name || r.id }));

  const teachers: Teacher[] = get("Teachers")
    .filter((r) => r.id)
    .map((r) => ({
      id: r.id,
      name: r.name || r.id,
      classTeacherOf: r.class_teacher_of || null,
    }));

  const assignments = get("Assignments")
    .filter((r) => r.teacher_id && r.class_id && r.subject_id)
    .map((r) => ({
      teacherId: r.teacher_id,
      classId: r.class_id,
      subjectId: r.subject_id,
    }));

  const links = get("ClassLinks")
    .filter((r) => r.class_id && r.subject_a && r.subject_b)
    .map((r) => ({
      classId: r.class_id,
      subjectA: r.subject_a,
      subjectB: r.subject_b,
    }));

  const periods = get("Periods")
    .filter((r) => r.id)
    .map((r, i) => ({
      id: r.id,
      start: r.start,
      end: r.end,
      fixedDay: isDay(r.fixed_day) ? r.fixed_day : null,
      _i: i,
    }))
    .sort((a, b) => {
      const sa = a.start || "99:99";
      const sb = b.start || "99:99";
      if (sa !== sb) return sa < sb ? -1 : 1;
      return a._i - b._i;
    })
    .map(({ _i, ...p }) => p);

  const availability = new Set<string>();
  for (const r of get("Availability")) {
    if (r.teacher_id && r.day && r.period_id) {
      availability.add(slotKey(r.teacher_id, r.day, r.period_id));
    }
  }

  const data: SchoolData = {
    classes,
    links,
    periods,
    teachers,
    assignments,
    availability,
  };

  const meta: Record<string, string> = {};
  for (const r of get("Meta")) if (r.key) meta[r.key] = r.value;

  let tempChanges: Change[] = [];
  if (meta.temp_changes) {
    try {
      tempChanges = JSON.parse(meta.temp_changes) as Change[];
    } catch {
      tempChanges = [];
    }
  }

  return {
    sheetId,
    data,
    subjects,
    teachers,
    classes,
    master: toEntries(get("MasterTimetable")),
    temp: toEntries(get("TempTimetable")),
    tempChanges,
    absent: get("AbsentList").map((r) => r.teacher_id).filter(Boolean),
    meta,
  };
}

/* --------------------- admin read (OAuth, cached 30s per sheet) -------------------- */

const adminCache = createTtlCache<LoadedData>(30_000);

export function invalidateCache(sheetId?: string) {
  adminCache.clear(sheetId);
}

export async function loadAll(force = false): Promise<LoadedData> {
  const sheetId = await getOrCreateSheet();
  if (!force) {
    const hit = adminCache.get(sheetId);
    if (hit) return hit;
  }
  const { sheets } = await getClients();
  const res = await sheets.spreadsheets.values.batchGet({
    spreadsheetId: sheetId,
    ranges: TAB_LIST,
  });
  const value = parseTabs(sheetId, tabMap(res.data.valueRanges));
  adminCache.set(sheetId, value);
  return value;
}

/* ------------------------- public read (API key, cached 60s) ------------------------ */

const publicCache = new Map<string, { at: number; value: LoadedData }>();

export async function loadPublic(sheetId: string): Promise<LoadedData> {
  const hit = publicCache.get(sheetId);
  if (hit && Date.now() - hit.at < 60_000) return hit.value;
  const sheets = getPublicSheetClient();
  const res = await sheets.spreadsheets.values.batchGet({ spreadsheetId: sheetId, ranges: TAB_LIST });
  const value = parseTabs(sheetId, tabMap(res.data.valueRanges));
  publicCache.set(sheetId, { at: Date.now(), value });
  return value;
}

/* ------------------------------- writes ------------------------------- */

export async function writeTab(
  tab: string,
  rows: (string | number | null | undefined)[][]
): Promise<void> {
  const { sheets } = await getClients();
  const sheetId = await getOrCreateSheet();
  await sheets.spreadsheets.values.clear({ spreadsheetId: sheetId, range: tab });
  const values = rows.map((r) => r.map((c) => (c ?? "").toString()));
  if (values.length) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: sheetId,
      range: `${tab}!A1`,
      valueInputOption: "RAW",
      requestBody: { values },
    });
  }
  invalidateCache();
}

export async function writeMasterAndMeta(
  entries: Entry[],
  meta: Record<string, string>
): Promise<void> {
  const { sheets } = await getClients();
  const sheetId = await getOrCreateSheet();
  const entryRows = entries.map((e) => [
    e.classId, e.day, e.periodId, e.subjectId, e.teacherId ?? "",
  ]);
  const metaRows = [["key", "value"], ...Object.entries(meta)];
  await sheets.spreadsheets.values.batchClear({
    spreadsheetId: sheetId,
    requestBody: { ranges: ["MasterTimetable", "Meta"] },
  });
  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId: sheetId,
    requestBody: {
      valueInputOption: "RAW",
      data: [
        { range: "MasterTimetable!A1", values: [TABS.MasterTimetable, ...entryRows] },
        { range: "Meta!A1", values: metaRows },
      ],
    },
  });
  invalidateCache();
}

/** Writes TempTimetable + Meta (merged) after a substitution run. */
export async function writeSubstitution(
  entries: Entry[],
  changes: Change[],
  absent: string[]
): Promise<void> {
  const current = await loadAll();
  const meta: Record<string, string> = {
    ...current.meta,
    temp_generated: new Date().toISOString(),
    temp_changes: JSON.stringify(changes),
  };

  const { sheets } = await getClients();
  const sheetId = await getOrCreateSheet();
  const entryRows = entries.map((e) => [
    e.classId, e.day, e.periodId, e.subjectId, e.teacherId ?? "",
  ]);
  const metaRows = [["key", "value"], ...Object.entries(meta)];
  const absentRows = [TABS.AbsentList, ...absent.map((id) => [id])];

  await sheets.spreadsheets.values.batchClear({
    spreadsheetId: sheetId,
    requestBody: { ranges: ["TempTimetable", "Meta", "AbsentList"] },
  });
  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId: sheetId,
    requestBody: {
      valueInputOption: "RAW",
      data: [
        { range: "TempTimetable!A1", values: [TABS.TempTimetable, ...entryRows] },
        { range: "Meta!A1", values: metaRows },
        { range: "AbsentList!A1", values: absentRows },
      ],
    },
  });
  invalidateCache();
}

export function subjectIdFromName(name: string): string {
  const id = name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return id || "SUBJECT";
}

export function nextTeacherId(existing: string[]): string {
  let max = 0;
  for (const id of existing) {
    const m = /^T(\d+)$/.exec(id.trim());
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return `T${String(max + 1).padStart(3, "0")}`;
}
