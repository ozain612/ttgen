import { Redis } from "@upstash/redis";
import { randomUUID } from "crypto";
import { redisEnv } from "./env";

export interface Named {
  id: string;
  name: string;
}

export interface InviteTeacher {
  id: string;
  name: string;
  classTeacherOf: string | null;
  rows: PendingRow[];
  availability: string[];
}

export interface InviteState {
  secret: string;
  open: boolean;
  classes: Named[];
  subjects: Named[];
  periods: { id: string }[];
  /** Fixed blocks, shown (and locked) on the availability grid */
  fixed: { day: string; periodId: string; name: string }[];
  /** approved teachers, for the "Already submitted? Edit" search */
  teachers: InviteTeacher[];
}

export interface PendingRow {
  classId: string;
  subjectId: string;
  subjectName: string;
}

export interface PendingSubmission {
  id: string;
  type: "new" | "change";
  /** set for change requests of an already-approved teacher */
  targetTeacherId: string | null;
  name: string;
  classTeacherOf: string | null;
  rows: PendingRow[];
  /** "day|periodId" keys */
  availability: string[];
  createdAt: string;
  original?: {
    name: string;
    classTeacherOf: string | null;
    rows: PendingRow[];
    availability: string[];
  } | null;
}

export function kvAvailable(): boolean {
  return redisEnv() !== null;
}

function client(): Redis {
  const env = redisEnv();
  if (!env) {
    throw new Error(
      "Teacher invites need Redis. Add KV_REST_API_URL and KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_URL/TOKEN) — see checkpoint.md."
    );
  }
  return new Redis({ url: env.url, token: env.token });
}

const inviteKey = (sheetId: string) => `ttgen:invite:${sheetId}`;
const secretKey = (secret: string) => `ttgen:secret:${secret}`;
const pendingKey = (sheetId: string) => `ttgen:pending:${sheetId}`;

export async function getInvite(sheetId: string): Promise<InviteState | null> {
  if (!kvAvailable()) return null;
  return (await client().get<InviteState>(inviteKey(sheetId))) ?? null;
}

export async function getSheetIdForSecret(secret: string): Promise<string | null> {
  if (!kvAvailable()) return null;
  return (await client().get<string>(secretKey(secret))) ?? null;
}

export async function saveInvite(sheetId: string, state: InviteState): Promise<void> {
  const old = await getInvite(sheetId);
  const redis = client();
  if (old && old.secret !== state.secret) {
    await redis.del(secretKey(old.secret));
  }
  await redis.set(inviteKey(sheetId), state);
  await redis.set(secretKey(state.secret), sheetId);
}

export function newSecret(): string {
  return randomUUID().replace(/-/g, "");
}

export async function revokeInvite(sheetId: string): Promise<void> {
  const old = await getInvite(sheetId);
  const redis = client();
  if (old) await redis.del(secretKey(old.secret));
  await redis.del(inviteKey(sheetId));
}

export async function listPending(sheetId: string): Promise<PendingSubmission[]> {
  if (!kvAvailable()) return [];
  return (await client().get<PendingSubmission[]>(pendingKey(sheetId))) ?? [];
}

export async function savePending(
  sheetId: string,
  list: PendingSubmission[]
): Promise<void> {
  await client().set(pendingKey(sheetId), list);
}

export async function addPending(
  sheetId: string,
  sub: PendingSubmission
): Promise<void> {
  const list = await listPending(sheetId);
  // a change request replaces an earlier still-pending submission for the same person
  const filtered = sub.type === "change"
    ? list.filter(
        (p) =>
          !(p.type === "change" && p.targetTeacherId === sub.targetTeacherId) &&
          !(p.type === "new" && p.name.toLowerCase() === sub.name.toLowerCase())
      )
    : list.filter((p) => !(p.type === "new" && p.name.toLowerCase() === sub.name.toLowerCase()));
  filtered.push(sub);
  await savePending(sheetId, filtered);
}
