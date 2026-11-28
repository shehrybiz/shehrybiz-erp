import { redirect } from "next/navigation";

/** Middleware handles auth/role redirect; this is a safe fallback. */
export default function RootPage() {
  redirect("/login");
}
