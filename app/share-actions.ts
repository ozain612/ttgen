"use server";

import { revalidatePath } from "next/cache";
import { loadAll } from "@/lib/data";
import { setShared } from "@/lib/sheets";

export async function setSharing(on: boolean): Promise<{ ok: boolean; error?: string }> {
  try {
    const loaded = await loadAll();
    await setShared(loaded.sheetId, on);
    revalidatePath("/admin/share");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}
