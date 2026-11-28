import type { AppRole } from "./roles";

export function homePathForRole(role: AppRole): string {
  return role === "admin" ? "/dashboard" : "/home";
}

export const ADMIN_ROUTES = [
  "/dashboard",
  "/employees",
  "/shops",
  "/vehicles",
  "/sales",
  "/billing",
  "/expenses",
  "/stakeholders",
  "/alerts",
  "/approvals",
  "/settings",
] as const;

export function isAdminPath(pathname: string): boolean {
  return ADMIN_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

export function isStorePath(pathname: string): boolean {
  return pathname === "/home" || pathname.startsWith("/home/");
}
