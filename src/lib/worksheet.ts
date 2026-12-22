// Reads a stored Univer workbook snapshot into plain tables, so locked,
// mobile, public and printed views don't need the spreadsheet engine.
import { format } from "numfmt";

export const WORKSHEET_RESULT = "See worksheet";
export const MAX_WORKSHEET_BYTES = 1024 * 1024;

const MAX_ROWS = 500;
const MAX_COLUMNS = 52;

type Style = { n?: { pattern?: string } | null; bl?: number };
type Cell = { v?: unknown; t?: number; s?: string | Style | null; p?: { body?: { dataStream?: string } } | null };
type Range = { startRow: number; endRow: number; startColumn: number; endColumn: number };
type Snapshot = {
  sheetOrder?: string[];
  sheets?: Record<string, { name?: string; cellData?: Record<string, Record<string, Cell>>; mergeData?: Range[] }>;
  styles?: Record<string, Style | null>;
};

export type TableCell = { text: string; bold: boolean; numeric: boolean; rowSpan: number; colSpan: number } | null;
export type TableSheet = { name: string; rows: TableCell[][]; truncated: boolean };

function cellText(cell: Cell | undefined, style: Style | null | undefined): string {
  if (!cell) return "";
  const rich = cell.p?.body?.dataStream;
  if (rich) return rich.replace(/\r\n$/, "").replace(/\r/g, "\n");
  const v = cell.v;
  if (v === undefined || v === null || v === "") return "";
  // Univer cell type 3 is boolean.
  if (cell.t === 3) return v === 1 || v === true ? "TRUE" : "FALSE";
  if (typeof v !== "number") return String(v);
  const pattern = style?.n?.pattern;
  if (pattern) {
    try {
      return format(pattern, v);
    } catch {
      // Fall through to the raw number for patterns numfmt can't read.
    }
  }
  return String(Number(v.toPrecision(12)));
}

export function worksheetToTables(data: unknown): TableSheet[] {
  const snapshot = (data ?? {}) as Snapshot;
  const tables: TableSheet[] = [];
  for (const sheetId of snapshot.sheetOrder ?? []) {
    const sheet = snapshot.sheets?.[sheetId];
    if (!sheet) continue;

    const cells = new Map<string, TableCell>();
    let lastRow = -1;
    let lastColumn = -1;
    let truncated = false;
    for (const [r, columns] of Object.entries(sheet.cellData ?? {})) {
      for (const [c, cell] of Object.entries(columns ?? {})) {
        const style = typeof cell?.s === "string" ? snapshot.styles?.[cell.s] : cell?.s;
        const text = cellText(cell, style);
        if (!text) continue;
        const row = Number(r);
        const column = Number(c);
        if (row >= MAX_ROWS || column >= MAX_COLUMNS) {
          truncated = true;
          continue;
        }
        cells.set(`${row}:${column}`, { text, bold: style?.bl === 1, numeric: typeof cell.v === "number", rowSpan: 1, colSpan: 1 });
        lastRow = Math.max(lastRow, row);
        lastColumn = Math.max(lastColumn, column);
      }
    }
    if (lastRow < 0) continue;

    const covered = new Set<string>();
    for (const m of sheet.mergeData ?? []) {
      const anchor = cells.get(`${m.startRow}:${m.startColumn}`);
      if (!anchor) continue;
      const endRow = Math.min(m.endRow, MAX_ROWS - 1);
      const endColumn = Math.min(m.endColumn, MAX_COLUMNS - 1);
      anchor.rowSpan = endRow - m.startRow + 1;
      anchor.colSpan = endColumn - m.startColumn + 1;
      lastRow = Math.max(lastRow, endRow);
      lastColumn = Math.max(lastColumn, endColumn);
      for (let r = m.startRow; r <= endRow; r++) {
        for (let c = m.startColumn; c <= endColumn; c++) {
          if (r !== m.startRow || c !== m.startColumn) covered.add(`${r}:${c}`);
        }
      }
    }

    const rows: TableCell[][] = [];
    for (let r = 0; r <= lastRow; r++) {
      const row: TableCell[] = [];
      for (let c = 0; c <= lastColumn; c++) {
        const key = `${r}:${c}`;
        // null marks a slot taken by a merged neighbour.
        row.push(covered.has(key) ? null : (cells.get(key) ?? { text: "", bold: false, numeric: false, rowSpan: 1, colSpan: 1 }));
      }
      rows.push(row);
    }
    tables.push({ name: sheet.name || "Sheet", rows, truncated });
  }
  return tables;
}
