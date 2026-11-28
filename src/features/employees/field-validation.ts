import { DEFAULT_PHONE_DIAL, PHONE_CODES } from "./phone-codes";

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

export function isTenDigits(value: string): boolean {
  return /^\d{10}$/.test(value);
}

/** Empty allowed; when filled must be exactly 10 digits. */
export function validateIqama(value: string): boolean {
  const digits = digitsOnly(value);
  if (!digits) return true;
  return isTenDigits(digits);
}

/** Empty allowed; when filled must be exactly 10 national digits. */
export function validateMobileNational(value: string): boolean {
  const digits = digitsOnly(value);
  if (!digits) return true;
  return isTenDigits(digits);
}

export function formatPhoneE164(dial: string, national: string): string {
  const d = digitsOnly(dial);
  const n = digitsOnly(national);
  if (!n) return "";
  if (!d) return n;
  return `+${d}${n}`;
}

export function parseStoredPhone(phone: string | null | undefined): {
  dial: string;
  national: string;
} {
  const raw = phone?.trim() ?? "";
  if (!raw) return { dial: DEFAULT_PHONE_DIAL, national: "" };

  const digits = digitsOnly(raw);
  const sorted = [...PHONE_CODES].sort((a, b) => b.dial.length - a.dial.length);

  for (const code of sorted) {
    if (digits.startsWith(code.dial) && digits.length > code.dial.length) {
      const national = digits.slice(code.dial.length);
      if (national.length <= 12) {
        return { dial: code.dial, national: national.slice(0, 10) };
      }
    }
  }

  if (digits.length === 10) {
    return { dial: DEFAULT_PHONE_DIAL, national: digits };
  }

  if (digits.length > 10) {
    return {
      dial: DEFAULT_PHONE_DIAL,
      national: digits.slice(-10),
    };
  }

  return { dial: DEFAULT_PHONE_DIAL, national: digits };
}
