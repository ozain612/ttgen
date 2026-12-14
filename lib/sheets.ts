import { google } from "googleapis";
import { getAccessToken } from "./session";
import {
  CLASSES_HEADER,
  FIXED_PERIODS_HEADER,
  PERIODS_HEADER,
  SUBJECTS_HEADER,
  SYSTEM_SUBJECTS,
  seedClassRows,
  seedFixedPeriodRows,
  seedPeriodRows,
} from "./defaults";
import { ensureSheet } from "./ensure-sheet";

export const SPREADSHEET_TITLE = "Timetable Generator Data";
const APP_PROP = { ttgen: "1" };

/** All tabs and their header row (planning.md section 3). */
export const TABS: Record<string, string[]> = {
  Teachers: ["id", "name", "class_teacher_of"],
  Classes: ["id", "name"],
  Subjects: ["id", "name"],
  Assignments: ["teacher_id", "class_id", "subject_id"],
  ClassLinks: ["class_id", "subject_a", "subject_b"],
  Periods: ["id", "start", "end", "fixed_day"],
  FixedPeriods: ["id", "name", "day", "period_id"],
  Availability: ["teacher_id", "day", "period_id"],
  MasterTimetable: ["class_id", "day", "period_id", "subject_id", "teacher_id"],
  AbsentList: ["teacher_id"],
  TempTimetable: ["class_id", "day", "period_id", "subject_id", "teacher_id"],
  Meta: ["key", "value"],
};

export const TAB_LIST = Object.keys(TABS);

/** Tabs already guaranteed to exist on this warm instance (keyed by sheet id). */
const ensuredTabs = new Set<string>();

/** OAuth clients for the signed-in admin (drive.file scope). */
export async function getClients() {
  const accessToken = await getAccessToken();
  const oauth = new google.auth.OAuth2();
  oauth.setCredentials({ access_token: accessToken });
  return {
    sheets: google.sheets({ version: "v4", auth: oauth }),
    drive: google.drive({ version: "v3", auth: oauth }),
  };
}

/** Public read-only Sheets client using an API key (viewer). */
export function getPublicSheetClient() {
  return google.sheets({ version: "v4", auth: process.env.GOOGLE_API_KEY });
}

export async function findSheet(): Promise<string | null> {
  const { drive } = await getClients();
  const res = await drive.files.list({
    q: `name='${SPREADSHEET_TITLE}' and trashed=false and appProperties has { key='ttgen' and value='1' }`,
    fields: "files(id,name)",
    spaces: "drive",
  });
  return res.data.files?.[0]?.id ?? null;
}

export async function createSheet(): Promise<string> {
  const { sheets, drive } = await getClients();
  const created = await sheets.spreadsheets.create({
    requestBody: {
      properties: { title: SPREADSHEET_TITLE },
      sheets: TAB_LIST.map((title) => ({ properties: { title } })),
    },
  });
  const sheetId = created.data.spreadsheetId!;

  // tag so we can find it again (drive.file only returns app-created files)
  await drive.files.update({
    fileId: sheetId,
    requestBody: { appProperties: APP_PROP },
  });

  const data = [
    {
      range: "Subjects!A1",
      values: [SUBJECTS_HEADER, ...SYSTEM_SUBJECTS],
    },
    {
      range: "Classes!A1",
      values: [CLASSES_HEADER, ...seedClassRows()],
    },
    {
      range: "Periods!A1",
      values: [PERIODS_HEADER, ...seedPeriodRows()],
    },
    {
      range: "FixedPeriods!A1",
      values: [FIXED_PERIODS_HEADER, ...seedFixedPeriodRows()],
    },
    ...TAB_LIST.filter(
      (t) => !["Subjects", "Classes", "Periods", "FixedPeriods"].includes(t)
    ).map((t) => ({
      range: `${t}!A1`,
      values: [TABS[t]],
    })),
  ];
  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId: sheetId,
    requestBody: { valueInputOption: "RAW", data },
  });
  ensuredTabs.add(sheetId);
  return sheetId;
}

/** Adds any tabs a sheet created by an older version is missing (e.g. FixedPeriods). */
async function ensureTabs(sheetId: string): Promise<void> {
  const { sheets } = await getClients();
  const meta = await sheets.spreadsheets.get({
    spreadsheetId: sheetId,
    fields: "sheets.properties.title",
  });
  const have = new Set(
    (meta.data.sheets ?? []).map((s) => s.properties?.title).filter(Boolean) as string[]
  );
  const missing = TAB_LIST.filter((t) => !have.has(t));
  if (missing.length === 0) return;
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: sheetId,
    requestBody: {
      requests: missing.map((title) => ({ addSheet: { properties: { title } } })),
    },
  });
  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId: sheetId,
    requestBody: {
      valueInputOption: "RAW",
      data: missing.map((t) => ({ range: `${t}!A1`, values: [TABS[t]] })),
    },
  });
}

// No global id cache: findSheet/createSheet use the signed-in user's token, so a
// cached id on a warm instance could point another admin at the wrong sheet.
export async function getOrCreateSheet(): Promise<string> {
  const id = await ensureSheet(findSheet, createSheet);
  if (!ensuredTabs.has(id)) {
    await ensureTabs(id);
    ensuredTabs.add(id);
  }
  return id;
}

export async function getSpreadsheetUrl(sheetId: string) {
  return `https://docs.google.com/spreadsheets/d/${sheetId}/edit`;
}

/** True when the sheet has an "anyone with the link" reader permission. */
export async function isShared(sheetId: string): Promise<boolean> {
  const { drive } = await getClients();
  const res = await drive.permissions.list({
    fileId: sheetId,
    fields: "permissions(id,type,role)",
  });
  return (res.data.permissions ?? []).some((p) => p.type === "anyone");
}

export async function setShared(sheetId: string, on: boolean): Promise<void> {
  const { drive } = await getClients();
  const res = await drive.permissions.list({
    fileId: sheetId,
    fields: "permissions(id,type,role)",
  });
  const anyone = (res.data.permissions ?? []).filter((p) => p.type === "anyone");
  if (on) {
    if (anyone.length === 0) {
      await drive.permissions.create({
        fileId: sheetId,
        requestBody: { type: "anyone", role: "reader" },
      });
    }
  } else {
    for (const p of anyone) {
      if (p.id) await drive.permissions.delete({ fileId: sheetId, permissionId: p.id });
    }
  }
}
