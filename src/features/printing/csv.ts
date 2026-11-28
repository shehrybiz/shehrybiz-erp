import type { ExportTable } from "./types";

function escapeCell(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export function downloadCsv(table: ExportTable): void {
  const header = table.columns.map((column) => escapeCell(column.header)).join(",");
  const lines = table.rows.map((row) =>
    table.columns
      .map((column) => escapeCell(String(row[column.key] ?? "")))
      .join(","),
  );
  const blob = new Blob([[header, ...lines].join("\r\n")], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${table.filename}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
