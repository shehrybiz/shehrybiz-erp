/** Shared PostgREST page math — fetch pageSize+1 to detect hasMore. */

export const DEFAULT_LIST_PAGE_SIZE = 24;
/** Soft cap for Print/PDF/Excel full-match export. */
export const EXPORT_LIST_CAP = 2000;
/** Hard cap for Settings → Trash list/export. */
export const TRASH_LIST_CAP = 50;

export type ListExportResult<T> = {
  rows: T[];
  truncated: boolean;
};

/** Slice an in-memory list for export; truncated only when length exceeds cap. */
export function sliceForExport<T>(
  rows: T[],
  cap = EXPORT_LIST_CAP,
): ListExportResult<T> {
  const truncated = rows.length > cap;
  return { rows: truncated ? rows.slice(0, cap) : rows, truncated };
}

export type ListPageParams = {
  page?: number;
  pageSize?: number;
};

export type ListPageResult<T> = {
  rows: T[];
  page: number;
  pageSize: number;
  hasMore: boolean;
};

export function normalizeListPage(params: ListPageParams = {}): {
  page: number;
  pageSize: number;
  from: number;
  to: number;
} {
  const pageSize = Math.min(
    Math.max(params.pageSize ?? DEFAULT_LIST_PAGE_SIZE, 1),
    100,
  );
  const page = Math.max(params.page ?? 1, 1);
  const from = (page - 1) * pageSize;
  const to = from + pageSize; // inclusive end = one extra row for hasMore
  return { page, pageSize, from, to };
}

export function sliceListPage<T>(
  raw: T[],
  page: number,
  pageSize: number,
): ListPageResult<T> {
  const hasMore = raw.length > pageSize;
  const rows = hasMore ? raw.slice(0, pageSize) : raw;
  return { rows, page, pageSize, hasMore };
}

/** Escape `%` / `_` / `\` for PostgREST `ilike` patterns. */
export function escapeIlike(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

export function ilikePattern(value: string): string {
  return `%${escapeIlike(value.trim())}%`;
}

/** Build a PostgREST `.or()` clause of quoted `ilike` filters. */
export function orIlikeColumns(columns: string[], value: string): string {
  const pattern = ilikePattern(value).replace(/"/g, '\\"');
  return columns.map((column) => `${column}.ilike."${pattern}"`).join(",");
}
