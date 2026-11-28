export type ExportColumn = {
  key: string;
  header: string;
};

export type ExportTable = {
  title: string;
  filename: string;
  columns: ExportColumn[];
  rows: Record<string, string | number | null | undefined>[];
};

export type PageExportHandlers = {
  getTable?: () => ExportTable | null;
  hasError?: () => boolean;
  print?: () => void;
};
