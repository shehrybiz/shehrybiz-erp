"use client";

import {
  A4_COLS,
  A4_LABEL_COUNT,
  A4_LABEL_H_MM,
  A4_LABEL_W_MM,
  A4_ROWS,
  type LabelEmployee,
} from "./label-types";

function storeLine(row: LabelEmployee): string {
  const name = row.store_name_en ?? row.store_name_ar ?? "";
  if (row.store_code && name) return `${row.store_code} · ${name}`;
  return row.store_code || name || "";
}

export function LabelCell({ employee }: { employee: LabelEmployee | null }) {
  if (!employee) {
    return <div className="label-cell label-cell--empty" />;
  }
  const shop = storeLine(employee);
  return (
    <div className="label-cell">
      <p className="label-name">{employee.name_en}</p>
      <p className="label-meta tabular-nums">{employee.employee_code ?? "—"}</p>
      {shop ? <p className="label-meta">{shop}</p> : null}
      {employee.job_position ? (
        <p className="label-meta">{employee.job_position}</p>
      ) : null}
    </div>
  );
}

/** A4 sheet: 3×11 cells of 70×25.4 mm. `startIndex` is 1-based (1–33). */
export function A4LabelSheet({
  employees,
  startIndex,
}: {
  employees: LabelEmployee[];
  startIndex: number;
}) {
  const start = Math.min(A4_LABEL_COUNT, Math.max(1, startIndex)) - 1;
  const cells: Array<LabelEmployee | null> = Array.from(
    { length: A4_LABEL_COUNT },
    () => null,
  );
  employees.forEach((employee, index) => {
    const slot = start + index;
    if (slot < A4_LABEL_COUNT) cells[slot] = employee;
  });

  return (
    <div
      className="label-sheet-a4"
      style={{
        width: `${A4_COLS * A4_LABEL_W_MM}mm`,
        height: `${A4_ROWS * A4_LABEL_H_MM}mm`,
        gridTemplateColumns: `repeat(${A4_COLS}, ${A4_LABEL_W_MM}mm)`,
        gridTemplateRows: `repeat(${A4_ROWS}, ${A4_LABEL_H_MM}mm)`,
      }}
    >
      {cells.map((employee, index) => (
        <LabelCell key={index} employee={employee} />
      ))}
    </div>
  );
}

/** Thermal strip: one label per employee at configured mm size. */
export function ThermalLabelStrip({
  employees,
  widthMm,
  heightMm,
}: {
  employees: LabelEmployee[];
  widthMm: number;
  heightMm: number;
}) {
  return (
    <div className="label-strip-thermal">
      {employees.map((employee) => (
        <div
          key={employee.id}
          className="label-thermal-frame"
          style={{ width: `${widthMm}mm`, height: `${heightMm}mm` }}
        >
          <LabelCell employee={employee} />
        </div>
      ))}
    </div>
  );
}

export const LABEL_PRINT_STYLES = `
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; font-family: Inter, Arial, sans-serif; color: #141820; }
  .label-sheet-a4 {
    display: grid;
    margin: 0 auto;
    page-break-after: always;
  }
  .label-strip-thermal {
    display: flex;
    flex-direction: column;
    gap: 0;
  }
  .label-thermal-frame {
    page-break-after: always;
    overflow: hidden;
  }
  .label-cell {
    overflow: hidden;
    padding: 1.5mm 2mm;
    border: 0.2mm solid #e2e8f0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    height: 100%;
    width: 100%;
  }
  .label-cell--empty { border-color: transparent; }
  .label-name {
    margin: 0;
    font-size: 11pt;
    font-weight: 700;
    line-height: 1.15;
    color: #152C5B;
  }
  .label-meta {
    margin: 0.4mm 0 0;
    font-size: 8pt;
    line-height: 1.2;
    color: #334155;
  }
`;
