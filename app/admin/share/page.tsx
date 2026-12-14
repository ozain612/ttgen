import { loadAll } from "@/lib/data";
import { getSpreadsheetUrl, isShared } from "@/lib/sheets";
import SharePanel from "@/components/SharePanel";

export default async function SharePage() {
  const loaded = await loadAll();
  let on = false;
  try {
    on = await isShared(loaded.sheetId);
  } catch {
    on = false;
  }
  return (
    <div className="page">
      <a className="back" href="/admin">
        ← Back
      </a>
      <h1>Share</h1>
      <SharePanel
        sheetId={loaded.sheetId}
        initialOn={on}
        sheetUrl={await getSpreadsheetUrl(loaded.sheetId)}
      />
    </div>
  );
}
