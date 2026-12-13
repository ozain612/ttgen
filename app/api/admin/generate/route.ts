import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { loadAll, writeMasterAndMeta } from "@/lib/data";
import { generateBest } from "@/lib/scheduler";

export async function POST() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ ok: false, message: "Not signed in." }, { status: 401 });
  }

  try {
    const loaded = await loadAll(true);
    if (loaded.data.classes.length === 0 || loaded.data.periods.length === 0) {
      return NextResponse.json({
        ok: false,
        message: "Add at least one class and one period first.",
      });
    }
    const result = generateBest(loaded.data);
    const best = result.best;
    await writeMasterAndMeta(best.entries, {
      last_generated: new Date().toISOString(),
      seed: String(best.seed),
      score: String(best.score.total),
    });
    return NextResponse.json({
      ok: true,
      message: "Timetable generated.",
      study: best.score.study,
      proxy: best.score.proxy,
      warnings: best.warnings.map((w) => w.message),
    });
  } catch (e) {
    return NextResponse.json({ ok: false, message: "Generation failed.", error: String(e) });
  }
}
