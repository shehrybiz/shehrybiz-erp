import { formatRiyadhDate } from "@/lib/riyadh-date";
import type { ZatcaDecoded } from "./types";

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function parseTlv(bytes: Uint8Array): Map<number, string> {
  const fields = new Map<number, string>();
  let offset = 0;
  const decoder = new TextDecoder("utf-8");

  while (offset + 2 <= bytes.length) {
    const tag = bytes[offset];
    const length = bytes[offset + 1];
    offset += 2;
    if (offset + length > bytes.length) break;
    const value = decoder.decode(bytes.subarray(offset, offset + length));
    fields.set(tag, value);
    offset += length;
  }

  return fields;
}

function base64ToBytes(raw: string): Uint8Array | null {
  const cleaned = raw.replace(/\s/g, "");
  try {
    const binary = atob(cleaned);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

function toNumber(value: string | undefined): number | null {
  if (!value) return null;
  const parsed = Number(value.replace(/,/g, "").trim());
  return Number.isFinite(parsed) ? round2(parsed) : null;
}

/** Decode Saudi ZATCA Phase-1 invoice QR (Base64 TLV tags 1–5). */
export function decodeZatcaQr(raw: string): ZatcaDecoded | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const bytes = base64ToBytes(trimmed);
  if (!bytes || bytes.length < 3) return null;

  const fields = parseTlv(bytes);
  if (fields.size === 0) return null;

  const invoiceDate = fields.get(3)?.trim() || null;
  let normalizedDate: string | null = null;
  if (invoiceDate) {
    const d = new Date(invoiceDate);
    if (!Number.isNaN(d.getTime())) {
      normalizedDate = formatRiyadhDate(d);
    } else if (/^\d{4}-\d{2}-\d{2}/.test(invoiceDate)) {
      normalizedDate = invoiceDate.slice(0, 10);
    }
  }

  return {
    sellerName: fields.get(1)?.trim() || null,
    vatNumber: fields.get(2)?.trim() || null,
    invoiceDate: normalizedDate,
    totalAmount: toNumber(fields.get(4)),
    taxAmount: toNumber(fields.get(5)),
    raw: trimmed,
  };
}

export function amountExclFromTotal(total: number, tax: number): number {
  return round2(Math.max(0, total - tax));
}

export function taxFromExcl(excl: number, rate = 0.15): number {
  return round2(excl * rate);
}

export function totalFromExcl(excl: number, tax: number): number {
  return round2(excl + tax);
}
