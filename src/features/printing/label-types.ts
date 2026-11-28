export type LabelEmployee = {
  id: string;
  employee_code: string | null;
  name_en: string;
  name_ar: string | null;
  job_position: string | null;
  store_code: string | null;
  store_name_en: string | null;
  store_name_ar: string | null;
};

export const A4_LABEL_W_MM = 70;
export const A4_LABEL_H_MM = 25.4;
export const A4_COLS = 3;
export const A4_ROWS = 11;
export const A4_LABEL_COUNT = A4_COLS * A4_ROWS;
