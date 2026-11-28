import * as XLSX from "xlsx";
import type { ExportTable } from "./types";

export function downloadXlsx(table: ExportTable): void {
  const sheetRows = table.rows.map((row) => {
    const out: Record<string, string | number> = {};
    for (const column of table.columns) {
      const value = row[column.key];
      out[column.header] = value == null ? "" : value;
    }
    return out;
  });
  const worksheet = XLSX.utils.json_to_sheet(sheetRows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Export");
  XLSX.writeFile(workbook, `${table.filename}.xlsx`);
}
