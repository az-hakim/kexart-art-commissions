import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Studio admin — IsratArt" },
      { name: "description", content: "Manage the IsratArt gallery, site content and commission requests." },
      { property: "og:title", content: "Studio admin — IsratArt" },
      { property: "og:description", content: "IsratArt content management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminLayout,
});

const tabs = [
  { to: "/admin", label: "Commissions", exact: true },
  { to: "/admin/gallery", label: "Gallery" },
  { to: "/admin/testimonials", label: "Testimonials" },
  { to: "/admin/subscribers", label: "Newsletter" },
  { to: "/admin/site", label: "Site content" },
  { to: "/admin/team", label: "Team" },
] as const;

function AdminLayout() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: isAdmin, isLoading } = useQuery({
    queryKey: ["is-admin", user.id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("claim_first_admin");
      if (error) throw error;
      return Boolean(data);
    },
  });

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-8">
            <Link to="/" className="font-display text-xl font-medium">
              IsratArt <span className="text-sm italic text-muted-foreground">studio</span>
            </Link>
            {isAdmin && (
              <nav className="flex flex-wrap gap-1">
                {tabs.map((t) => (
                  <Link
                    key={t.to}
                    to={t.to}
                    activeOptions={{ exact: "exact" in t }}
                    className="rounded-full px-4 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                    activeProps={{ className: "bg-primary text-primary-foreground hover:text-primary-foreground" }}
                  >
                    {t.label}
                  </Link>
                ))}
              </nav>
            )}
          </div>
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <span className="hidden sm:inline">{user.email}</span>
            <Button variant="outline" size="sm" onClick={signOut}>
              Sign out
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-10">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : isAdmin ? (
          <Outlet />
        ) : (
          <div className="mx-auto max-w-md py-20 text-center">
            <h1 className="font-display text-2xl">No admin access</h1>
            <p className="mt-3 text-sm text-muted-foreground">
              Ask the studio owner to add {user.email} on the Team page.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
