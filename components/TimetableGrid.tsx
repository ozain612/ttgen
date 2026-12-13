import type { Grid } from "@/lib/viewmodel";

export default function TimetableGrid({ grid }: { grid: Grid }) {
  return (
    <table className="tt">
      <thead>
        <tr>
          <th>Day</th>
          {grid.periods.map((p) => (
            <th key={p.id}>{p.label}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {grid.rows.map((row) => (
          <tr key={row.day}>
            <th>{row.day}</th>
            {row.cells.map((cell, i) => {
              const cls = cell?.special ? "special" : cell?.changed ? "changed" : "";
              return (
                <td key={i} className={cls}>
                  {cell?.lines.map((l, li) => (
                    <div key={li}>
                      <div>{l.main}</div>
                      {l.sub ? <div className="sub">{l.sub}</div> : null}
                    </div>
                  ))}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
