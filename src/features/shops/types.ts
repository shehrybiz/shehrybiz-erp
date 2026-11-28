export type Shop = {
  id: string;
  store_code: string | null;
  name_en: string;
  name_ar: string | null;
  category: string | null;
  photo_key: string | null;
  google_map_url: string | null;
  cr_expiry: string | null;
  license_expiry: string | null;
  rent_expiry: string | null;
  created_at: string;
};

export type ShopInput = {
  name_en: string;
  name_ar: string;
  category: string;
  google_map_url: string;
  cr_expiry: string;
  license_expiry: string;
  rent_expiry: string;
};
