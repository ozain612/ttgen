import { google } from "googleapis";
import { getAccessToken } from "./session";
import { DEFAULT_CLASSES, DEFAULT_PERIODS } from "./defaults";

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
  Availability: ["teacher_id", "day", "period_id"],
  MasterTimetable: ["class_id", "day", "period_id", "subject_id", "teacher_id"],
  AbsentList: ["teacher_id"],
  TempTimetable: ["class_id", "day", "period_id", "subject_id", "teacher_id"],
  Meta: ["key", "value"],
};

export const TAB_LIST = Object.keys(TABS);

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
      values: [
        ["id", "name"],
        ["S_CCA", "CCA"],
        ["S_STUDY", "Study Period"],
        ["S_PROXY", "Proxy"],
      ],
    },
    {
      range: "Classes!A1",
      values: [TABS.Classes, ...DEFAULT_CLASSES.map((c) => [c.id, c.name])],
    },
    {
      range: "Periods!A1",
      values: [TABS.Periods, ...DEFAULT_PERIODS.map((p) => [p.id, p.start, p.end, p.fixedDay ?? ""])],
    },
    ...TAB_LIST.filter((t) => !["Subjects", "Classes", "Periods"].includes(t)).map((t) => ({
      range: `${t}!A1`,
      values: [TABS[t]],
    })),
  ];
  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId: sheetId,
    requestBody: { valueInputOption: "RAW", data },
  });
  return sheetId;
}

let cachedSheetId: string | null = null;

export async function getOrCreateSheet(): Promise<string> {
  if (cachedSheetId) return cachedSheetId;
  const found = await findSheet();
  const id = found ?? (await createSheet());
  cachedSheetId = id;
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
