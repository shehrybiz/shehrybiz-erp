export type PhoneCode = {
  iso: string;
  dial: string;
  labelEn: string;
};

/** GCC-focused dial list (default SA). Dial digits only, no plus. */
export const PHONE_CODES: PhoneCode[] = [
  { iso: "SA", dial: "966", labelEn: "Saudi Arabia" },
  { iso: "AE", dial: "971", labelEn: "United Arab Emirates" },
  { iso: "BH", dial: "973", labelEn: "Bahrain" },
  { iso: "KW", dial: "965", labelEn: "Kuwait" },
  { iso: "OM", dial: "968", labelEn: "Oman" },
  { iso: "QA", dial: "974", labelEn: "Qatar" },
  { iso: "EG", dial: "20", labelEn: "Egypt" },
  { iso: "IN", dial: "91", labelEn: "India" },
  { iso: "PK", dial: "92", labelEn: "Pakistan" },
  { iso: "BD", dial: "880", labelEn: "Bangladesh" },
  { iso: "PH", dial: "63", labelEn: "Philippines" },
  { iso: "ID", dial: "62", labelEn: "Indonesia" },
];

export const DEFAULT_PHONE_DIAL = "966";
