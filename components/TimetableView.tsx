"use client";

import { useState } from "react";
import type { Grid } from "@/lib/viewmodel";
import { gridToMatrix } from "@/lib/viewmodel";
import { downloadPdf } from "@/lib/pdf";
import { downloadCsv } from "@/lib/csv";
import TimetableGrid from "./TimetableGrid";

export default function TimetableView({
  options,
  grids,
  baseName,
  emptyMessage,
}: {
  options: { key: string; label: string }[];
  grids: Record<string, Grid>;
  baseName: string;
  emptyMessage: string;
}) {
  const [key, setKey] = useState(options[0]?.key ?? "");

  if (options.length === 0) {
    return <p>{emptyMessage}</p>;
  }

  const current = grids[key] ?? grids[options[0].key];
  const allGrids = options.map((o) => grids[o.key]).filter(Boolean);
  const selName = options.find((o) => o.key === key)?.label ?? "timetable";

  return (
    <div>
      <div className="topbar">
        <label>
          View:{" "}
          <select value={key} onChange={(e) => setKey(e.target.value)}>
            {options.map((o) => (
              <option key={o.key} value={o.key}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => downloadPdf([current], `${baseName}-${selName}.pdf`)}>
            Download PDF (this class)
          </button>
          <button onClick={() => downloadPdf(allGrids, `${baseName}-all.pdf`)}>
            Download PDF (all classes)
          </button>
          <button className="secondary" onClick={() => downloadCsv(`${baseName}-${selName}`, gridToMatrix(current))}>
            Export CSV
          </button>
        </div>
      </div>
      <TimetableGrid grid={current} />
    </div>
  );
}
