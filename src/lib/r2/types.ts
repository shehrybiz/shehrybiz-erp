export type R2ObjectPrefix =
  | "employees"
  | "stores"
  | "vehicles"
  | "receipts"
  | "bills"
  | "cash-handovers"
  | "templates"
  | "misc";

/** Convention: `{prefix}/{entityId}/{filename}.webp` */
export function buildObjectKey(
  prefix: R2ObjectPrefix,
  entityId: string,
  filename: string,
): string {
  const safe = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `${prefix}/${entityId}/${safe}`;
}
