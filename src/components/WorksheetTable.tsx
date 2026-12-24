import { worksheetToTables } from "@/lib/worksheet";

export default function WorksheetTable({ data }: { data: unknown }) {
  const sheets = worksheetToTables(data);
  if (sheets.length === 0) return <p className="text-label text-fg-muted">The worksheet is empty.</p>;

  return (
    <div className="flex flex-col gap-3">
      {sheets.map((sheet, i) => (
        <div key={i} className="min-w-0">
          {sheets.length > 1 && <div className="text-caption font-semibold text-fg-muted mb-1">{sheet.name}</div>}
          <div className="overflow-x-auto print:overflow-visible">
            <table className="border-collapse text-caption text-fg">
              <tbody>
                {sheet.rows.map((row, r) => (
                  <tr key={r} className="break-inside-avoid">
                    {row.map((cell, c) =>
                      cell ? (
                        <td
                          key={c}
                          rowSpan={cell.rowSpan}
                          colSpan={cell.colSpan}
                          className={`border border-line px-2 py-1 whitespace-pre-wrap align-top ${cell.bold ? "font-bold" : ""} ${cell.numeric ? "text-right font-mono-data" : ""}`}
                        >
                          {cell.text}
                        </td>
                      ) : null
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {sheet.truncated && <p className="text-caption text-fg-muted mt-1">Only the first 500 rows and 52 columns are shown here.</p>}
        </div>
      ))}
    </div>
  );
}
