import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { hasAdminAccess } from "@/lib/auth/roles";

export type AdminSession = {
  userId: string;
  email: string | null;
  roles: string[];
  isAdmin: boolean;
};

/**
 * Server-verified studio session.
 *
 * Throws when there is no valid bearer token (the global `attachSupabaseAuth`
 * middleware adds it in the browser), so callers can redirect to /auth. Admin-ness is
 * read from `user_roles` under RLS — a user can always see their own rows — rather than
 * trusting anything the client sends.
 */
export const getAdminSession = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AdminSession> => {
    const { data, error } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);

    if (error) {
      console.error("[admin] role lookup failed", error);
      throw new Error("Could not verify studio access.");
    }

    const roles = (data ?? []).map((row) => row.role);
    const email = typeof context.claims.email === "string" ? context.claims.email : null;

    return {
      userId: context.userId,
      email,
      roles,
      isAdmin: hasAdminAccess(roles),
    };
  });
