/** Common Saudi banks with Mudad/WPS-style bank codes. */
export type SaudiBank = {
  code: string;
  name_en: string;
  name_ar: string;
};

export const SAUDI_BANKS: SaudiBank[] = [
  { code: "RJHI", name_en: "Al Rajhi Bank", name_ar: "مصرف الراجحي" },
  { code: "NCBK", name_en: "Saudi National Bank (SNB)", name_ar: "البنك الأهلي السعودي" },
  { code: "RIBL", name_en: "Riyad Bank", name_ar: "بنك الرياض" },
  { code: "SABB", name_en: "Saudi Awwal Bank (SABB)", name_ar: "البنك السعودي الأول" },
  { code: "BSFR", name_en: "Banque Saudi Fransi", name_ar: "البنك السعودي الفرنسي" },
  { code: "ARNB", name_en: "Arab National Bank", name_ar: "البنك العربي الوطني" },
  { code: "BJAZ", name_en: "Bank AlJazira", name_ar: "بنك الجزيرة" },
  { code: "INMA", name_en: "Bank Albilad", name_ar: "بنك البلاد" },
  { code: "ALBI", name_en: "Alinma Bank", name_ar: "مصرف الإنماء" },
  { code: "EBIL", name_en: "Emirates NBD Saudi", name_ar: "الإمارات دبي الوطني" },
  { code: "GULF", name_en: "Gulf International Bank", name_ar: "بنك الخليج الدولي" },
  { code: "BMUS", name_en: "Bank Muscat", name_ar: "بنك مسقط" },
  { code: "NBOB", name_en: "National Bank of Bahrain", name_ar: "بنك البحرين الوطني" },
  { code: "QNBA", name_en: "Qatar National Bank", name_ar: "بنك قطر الوطني" },
  { code: "STCP", name_en: "STC Bank", name_ar: "بنك إس تي سي" },
  { code: "D360", name_en: "D360 Bank", name_ar: "بنك D360" },
];

export function bankByCode(code: string | null | undefined): SaudiBank | undefined {
  if (!code) return undefined;
  return SAUDI_BANKS.find((bank) => bank.code === code);
}

export function bankNameForCode(code: string | null | undefined): string {
  return bankByCode(code)?.name_en ?? "";
}
