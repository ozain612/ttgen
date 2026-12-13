import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { Grid } from "./viewmodel";

function cellText(cell: Grid["rows"][number]["cells"][number]): string {
  if (!cell) return "";
  return cell.lines
    .map((l) => (l.sub ? `${l.main}\n${l.sub}` : l.main))
    .join("\n");
}

/** Landscape A4, days as rows, periods as columns, one page per grid. */
export function downloadPdf(grids: Grid[], filename: string): void {
  if (typeof window === "undefined" || grids.length === 0) return;
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });

  grids.forEach((grid, index) => {
    if (index > 0) doc.addPage();
    doc.setFontSize(14);
    doc.text(grid.title, 30, 30);

    const head = [["Day", ...grid.periods.map((p) => p.label)]];
    const body = grid.rows.map((r) => [r.day, ...r.cells.map(cellText)]);
    const flags = grid.rows.map((r) => r.cells.map((c) => (c ? { special: c.special, changed: c.changed } : null)));

    autoTable(doc, {
      head,
      body,
      startY: 42,
      styles: { fontSize: 8, cellPadding: 3, overflow: "linebreak", valign: "middle", halign: "center" },
      headStyles: { fillColor: [230, 230, 230], textColor: 0, fontStyle: "bold" },
      columnStyles: { 0: { cellWidth: 70, halign: "left" } },
      didParseCell(data) {
        if (data.section !== "body" || data.column.index === 0) return;
        const f = flags[data.row.index]?.[data.column.index - 1];
        if (!f) return;
        if (f.special) {
          data.cell.styles.fillColor = [0, 0, 0];
          data.cell.styles.textColor = [255, 255, 255];
        } else if (f.changed) {
          data.cell.styles.fillColor = [255, 246, 204];
        }
      },
    });
  });

  doc.save(filename.endsWith(".pdf") ? filename : `${filename}.pdf`);
}
