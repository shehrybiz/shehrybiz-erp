/** SAMA-licensed banks. `code` is the 4-letter SWIFT bank identifier stored on the employee. */
export type SaudiBank = {
  code: string;
  name_en: string;
  name_ar: string;
};

export const SAUDI_BANKS: SaudiBank[] = [
  { code: "ADCB", name_en: "Abu Dhabi Commercial Bank", name_ar: "بنك أبوظبي التجاري" },
  { code: "RJHI", name_en: "Al Rajhi Bank", name_ar: "مصرف الراجحي" },
  { code: "INMA", name_en: "Alinma Bank", name_ar: "مصرف الإنماء" },
  { code: "ARNB", name_en: "Arab National Bank", name_ar: "البنك العربي الوطني" },
  { code: "ALBI", name_en: "Bank Albilad", name_ar: "بنك البلاد" },
  { code: "BJAZ", name_en: "Bank AlJazira", name_ar: "بنك الجزيرة" },
  { code: "BMUS", name_en: "Bank Muscat", name_ar: "بنك مسقط" },
  { code: "BKCH", name_en: "Bank of China", name_ar: "بنك الصين" },
  { code: "BJOR", name_en: "Bank of Jordan", name_ar: "بنك الأردن" },
  { code: "BRIS", name_en: "Bank Syariah Indonesia", name_ar: "بنك الشريعة الإندونيسي" },
  { code: "BMIS", name_en: "Banque Misr", name_ar: "بنك مصر" },
  { code: "BSFR", name_en: "Banque Saudi Fransi", name_ar: "البنك السعودي الفرنسي" },
  { code: "BNPA", name_en: "BNP Paribas", name_ar: "بي إن بي باريبا" },
  { code: "DBAK", name_en: "D360 Bank", name_ar: "بنك D360" },
  { code: "DEUT", name_en: "Deutsche Bank", name_ar: "دويتشه بنك" },
  { code: "EBIL", name_en: "Emirates NBD", name_ar: "بنك الإمارات دبي الوطني" },
  { code: "FABM", name_en: "First Abu Dhabi Bank", name_ar: "بنك أبوظبي الأول" },
  { code: "GULF", name_en: "Gulf International Bank", name_ar: "بنك الخليج الدولي" },
  { code: "ICBK", name_en: "Industrial and Commercial Bank of China", name_ar: "البنك الصناعي والتجاري الصيني" },
  { code: "CHAS", name_en: "J.P. Morgan Chase Bank", name_ar: "جي بي مورغان تشيس" },
  { code: "BOTK", name_en: "MUFG Bank", name_ar: "بنك ميتسوبيشي يو إف جي" },
  { code: "NBOB", name_en: "National Bank of Bahrain", name_ar: "بنك البحرين الوطني" },
  { code: "NBEG", name_en: "National Bank of Egypt", name_ar: "البنك الأهلي المصري" },
  { code: "NBIQ", name_en: "National Bank of Iraq", name_ar: "المصرف الأهلي العراقي" },
  { code: "NBOK", name_en: "National Bank of Kuwait", name_ar: "بنك الكويت الوطني" },
  { code: "NBPA", name_en: "National Bank of Pakistan", name_ar: "البنك الوطني الباكستاني" },
  { code: "QNBA", name_en: "Qatar National Bank", name_ar: "بنك قطر الوطني" },
  { code: "RIBL", name_en: "Riyad Bank", name_ar: "بنك الرياض" },
  { code: "SABB", name_en: "Saudi Awwal Bank", name_ar: "البنك السعودي الأول" },
  { code: "NCBK", name_en: "Saudi National Bank", name_ar: "البنك الأهلي السعودي" },
  { code: "BSHR", name_en: "Sohar International Bank", name_ar: "بنك صحار الدولي" },
  { code: "SCBL", name_en: "Standard Chartered Bank", name_ar: "بنك ستاندرد تشارترد" },
  { code: "STCB", name_en: "STC Bank", name_ar: "بنك إس تي سي" },
  { code: "SIBC", name_en: "The Saudi Investment Bank", name_ar: "البنك السعودي للاستثمار" },
  { code: "TBIQ", name_en: "Trade Bank of Iraq", name_ar: "المصرف العراقي للتجارة" },
  { code: "UBSW", name_en: "UBS", name_ar: "بنك يو بي إس" },
  { code: "VISN", name_en: "Vision Bank", name_ar: "بنك فيجن" },
  { code: "TCZB", name_en: "Ziraat Bankası", name_ar: "بنك زراعات" },
];

/** Codes saved before the list was corrected. */
const BANK_CODE_ALIASES: Record<string, string> = {
  STCP: "STCB",
  D360: "DBAK",
};

export function bankByCode(code: string | null | undefined): SaudiBank | undefined {
  if (!code) return undefined;
  const key = code.trim().toUpperCase();
  const canonical = BANK_CODE_ALIASES[key] ?? key;
  return SAUDI_BANKS.find((bank) => bank.code === canonical);
}

export function bankNameForCode(code: string | null | undefined): string {
  return bankByCode(code)?.name_en ?? "";
}

export function bankOptionLabel(code: string | null | undefined, arabic: boolean): string {
  const bank = bankByCode(code);
  if (!bank) return code?.trim() || "";
  const name = arabic && bank.name_ar ? bank.name_ar : bank.name_en;
  return `${bank.code} · ${name}`;
}
