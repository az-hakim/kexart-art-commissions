import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { hasAdminAccess } from "@/lib/auth/roles";

/** JSON-shaped value: the log stores plain columns, not class instances. */
export type AuditValue =
  string | number | boolean | null | AuditValue[] | { [key: string]: AuditValue };

export type AuditEntry = {
  id: number;
  created_at: string;
  actor_id: string | null;
  actor_email: string | null;
  action: "insert" | "update" | "delete";
  entity: string;
  entity_id: string | null;
  changed: Record<string, AuditValue> | null;
};

export type AuditResult = { available: boolean; rows: AuditEntry[] };

/**
 * Generated Supabase types predate `admin_audit_log` (schema changes are never hand-edited
 * into `src/integrations/supabase/types.ts`), so the one call is typed narrowly here.
 */
type AuditQuery = {
  select: (columns: string) => {
    order: (
      column: string,
      options: { ascending: boolean },
    ) => {
      limit: (count: number) => PromiseLike<{
        data: AuditEntry[] | null;
        error: { message: string; code?: string } | null;
      }>;
    };
  };
};

/** Most recent studio changes, admin only. RLS re-checks the role in the database. */
export const listAdminActivity = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AuditResult> => {
    const { data: roles } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    if (!hasAdminAccess((roles ?? []).map((r) => r.role))) throw new Error("Forbidden");

    const table = (context.supabase as unknown as { from: (name: string) => AuditQuery }).from(
      "admin_audit_log",
    );
    const { data, error } = await table
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);

    if (error) {
      // 42P01 = the migration has not been applied to this project yet.
      if (error.code === "42P01" || /admin_audit_log/.test(error.message)) {
        return { available: false, rows: [] };
      }
      console.error("[audit] read failed", error.message);
      throw new Error("Could not load the activity log.");
    }
    return { available: true, rows: data ?? [] };
  });
