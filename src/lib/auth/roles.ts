export type AppRole = "admin" | "store_user";

export type UserProfile = {
  id: string;
  role: AppRole;
  assigned_store_id: string | null;
  is_active: boolean;
  preferred_lang: "en" | "ar";
  full_name?: string | null;
};

export function isAdmin(profile: Pick<UserProfile, "role"> | null | undefined) {
  return profile?.role === "admin";
}

export function isStoreUser(
  profile: Pick<UserProfile, "role"> | null | undefined,
) {
  return profile?.role === "store_user";
}
