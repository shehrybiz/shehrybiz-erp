# printing

Admin universal toolbar (Print / PDF / Excel / CSV).

- `PageExportProvider` wraps the admin shell
- Pages call `useRegisterPageExport(() => ExportTable | null)` to supply rows
- PDF uses `@react-pdf/renderer` with institution letterhead / watermark from Settings
- Excel uses `xlsx`; CSV is client-built; Print uses `window.print()` (sidebar hidden)

## Address labels

- `LabelsDialog` from Employees → Print labels
- A4 33-label sheet (`70 × 25.4 mm`, 3×11) with start cell, or thermal strip
- Defaults in Settings → Address labels (`label_print_settings`)
- Print via `react-to-print`

## CR80 ID cards

- Employee card → ID Card dialog + `id-card-pdf.tsx`
