/**
 * Role helpers (pure, unit tested).
 *
 * The database is the authority — see `public.is_admin()` in
 * `supabase/migrations/20261129100500_phase1_admin_guard.sql`. These helpers decide
 * what the UI shows and are always backed by a server-side check.
 */

/** Roles that may open `/admin`. */
export const ADMIN_ROLES = ["super_admin", "admin"] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];
export type AppRole = AdminRole | "customer";

export const ROLE_LABELS: Record<AppRole, string> = {
  super_admin: "Super admin",
  admin: "Admin",
  customer: "Customer",
};

export const ROLE_HINTS: Record<AppRole, string> = {
  super_admin: "Full access, including managing other admins.",
  admin: "Runs the studio: gallery, content, requests and orders.",
  customer: "Can track their own commissions.",
};

export function isAdminRole(role: unknown): role is AdminRole {
  return typeof role === "string" && (ADMIN_ROLES as readonly string[]).includes(role);
}

/** True when any of the user's roles grants studio access. */
export function hasAdminAccess(roles: readonly string[]): boolean {
  return roles.some(isAdminRole);
}

/** True when the user may add and remove other admins. */
export function canManageTeam(roles: readonly string[]): boolean {
  return hasAdminAccess(roles);
}

/** The strongest role held, or null when the user has none. */
export function highestRole(roles: readonly string[]): AppRole | null {
  if (roles.includes("super_admin")) return "super_admin";
  if (roles.includes("admin")) return "admin";
  if (roles.includes("customer")) return "customer";
  return null;
}

export function roleLabel(role: string): string {
  return ROLE_LABELS[role as AppRole] ?? role;
}
