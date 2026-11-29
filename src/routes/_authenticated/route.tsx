import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getAdminSession, type AdminSession } from "@/lib/admin.functions";

/**
 * Studio-only layout.
 *
 * The check runs in `beforeLoad` through a server function, so admin-ness is decided by
 * `user_roles` on the server, not by anything the browser claims. A missing session and a
 * signed-in non-admin both land on /auth; RLS still protects every row in the database.
 */
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async (): Promise<{ session: AdminSession }> => {
    let session: AdminSession | undefined;
    try {
      session = await getAdminSession();
    } catch {
      // No valid token: treated as signed out.
      session = undefined;
    }

    if (!session) throw redirect({ to: "/auth" });
    if (!session.isAdmin) throw redirect({ to: "/auth", search: { denied: "no-access" } });

    return { session };
  },
  component: () => <Outlet />,
});
